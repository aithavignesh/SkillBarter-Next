import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env";
import { AppError } from "../../middleware/errorHandler";
import { sendEmail, isEmailConfigured } from "../../utils/email";

export interface ValidatedUpload {
  mimeType: string;
  extension: string;
  kind: "image" | "video" | "document";
  width?: number;
  height?: number;
  sha256: string;
}

const IMAGE_LIMIT_BYTES = 10 * 1024 * 1024; // 10 MB
const VIDEO_LIMIT_BYTES = 25 * 1024 * 1024; // 25 MB
const DOC_LIMIT_BYTES = 10 * 1024 * 1024;   // 10 MB
const RESUME_LIMIT_BYTES = 5 * 1024 * 1024; // 5 MB

function parsePngDimensions(buf: Buffer): { width?: number; height?: number } {
  if (buf.length < 24) return {};
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function parseGifDimensions(buf: Buffer): { width?: number; height?: number } {
  if (buf.length < 10) return {};
  return {
    width: buf.readUInt16LE(6),
    height: buf.readUInt16LE(8),
  };
}

function parseJpegDimensions(buf: Buffer): { width?: number; height?: number } {
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    if (marker === undefined) break;
    const blockLength = buf.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3 && offset + 9 < buf.length) {
      return {
        height: buf.readUInt16BE(offset + 5),
        width: buf.readUInt16BE(offset + 7),
      };
    }
    if (blockLength < 2) break;
    offset += 2 + blockLength;
  }
  return {};
}

export function validateBinaryUpload(
  buffer: Buffer,
  declaredMime: string,
  originalName: string,
  mode: "media" | "resume"
): ValidatedUpload {
  if (!buffer || buffer.length === 0) {
    throw new AppError("Uploaded file is empty", 400, "EMPTY_FILE");
  }

  const extLower = path.extname(originalName).toLowerCase();
  if ([".html", ".htm", ".svg", ".js", ".mjs", ".exe", ".bat", ".sh", ".php"].includes(extLower)) {
    throw new AppError("Unsupported or unsafe file type", 400, "UNSAFE_FILE_TYPE");
  }

  let detected: { mimeType: string; extension: string; kind: "image" | "video" | "document"; width?: number; height?: number } | null = null;

  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    detected = { mimeType: "image/png", extension: ".png", kind: "image", ...parsePngDimensions(buffer) };
  } else if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    detected = { mimeType: "image/jpeg", extension: ".jpg", kind: "image", ...parseJpegDimensions(buffer) };
  } else if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    detected = { mimeType: "image/webp", extension: ".webp", kind: "image" };
  } else if (
    buffer.length >= 6 &&
    (buffer.subarray(0, 6).toString("ascii") === "GIF87a" || buffer.subarray(0, 6).toString("ascii") === "GIF89a")
  ) {
    detected = { mimeType: "image/gif", extension: ".gif", kind: "image", ...parseGifDimensions(buffer) };
  } else if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    detected = { mimeType: "application/pdf", extension: ".pdf", kind: "document" };
  } else if (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04 &&
    (extLower === ".docx" || declaredMime.includes("wordprocessingml"))
  ) {
    detected = {
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      extension: ".docx",
      kind: "document",
    };
  } else if (buffer.length >= 8 && buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    detected = { mimeType: "video/mp4", extension: ".mp4", kind: "video" };
  } else if (buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) {
    detected = { mimeType: "video/webm", extension: ".webm", kind: "video" };
  }

  if (!detected) {
    throw new AppError("Unsupported file format or mismatched file signature", 400, "UNSUPPORTED_FILE_FORMAT");
  }

  if (mode === "resume" && detected.kind !== "document") {
    throw new AppError("Resume uploads must be PDF or DOCX documents", 400, "INVALID_RESUME_TYPE");
  }

  const maxSize =
    mode === "resume"
      ? RESUME_LIMIT_BYTES
      : detected.kind === "video"
        ? VIDEO_LIMIT_BYTES
        : detected.kind === "document"
          ? DOC_LIMIT_BYTES
          : IMAGE_LIMIT_BYTES;

  if (buffer.length > maxSize) {
    throw new AppError(
      `File exceeds maximum size limit of ${Math.round(maxSize / (1024 * 1024))}MB`,
      400,
      "FILE_TOO_LARGE"
    );
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  return { ...detected, sha256 };
}

function isS3Configured(): boolean {
  return Boolean(env.AWS_S3_BUCKET && env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY);
}

function getLocalStorageRoot(): string {
  return path.resolve(process.cwd(), env.MEDIA_STORAGE_DIR || "uploads/cms");
}

function signS3Request(
  method: "PUT" | "GET" | "DELETE",
  key: string,
  payloadHash: string,
  contentType?: string
): { url: string; headers: Record<string, string> } {
  const bucket = env.AWS_S3_BUCKET!;
  const region = env.AWS_S3_REGION || "us-east-1";
  const endpointBase = (env.AWS_S3_ENDPOINT || `https://${bucket}.s3.${region}.amazonaws.com`).replace(/\/+$/, "");
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  const targetUrl = env.AWS_S3_ENDPOINT ? `${endpointBase}/${bucket}/${encodedKey}` : `${endpointBase}/${encodedKey}`;
  const parsed = new URL(targetUrl);

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);

  const canonicalHeadersList: Array<[string, string]> = [
    ...(contentType ? ([["content-type", contentType]] as Array<[string, string]>) : []),
    ["host", parsed.host],
    ["x-amz-content-sha256", payloadHash],
    ["x-amz-date", amzDate],
  ];
  canonicalHeadersList.sort((a, b) => a[0].localeCompare(b[0]));

  const canonicalHeaders = canonicalHeadersList.map(([k, v]) => `${k}:${v}\n`).join("");
  const signedHeaders = canonicalHeadersList.map(([k]) => k).join(";");
  const canonicalRequest = [
    method,
    parsed.pathname,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const scope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    crypto.createHash("sha256").update(canonicalRequest).digest("hex"),
  ].join("\n");

  const kDate = crypto.createHmac("sha256", `AWS4${env.AWS_SECRET_ACCESS_KEY}`).update(dateStamp).digest();
  const kRegion = crypto.createHmac("sha256", kDate).update(region).digest();
  const kService = crypto.createHmac("sha256", kRegion).update("s3").digest();
  const kSigning = crypto.createHmac("sha256", kService).update("aws4_request").digest();
  const signature = crypto.createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  const headers: Record<string, string> = {
    "x-amz-date": amzDate,
    "x-amz-content-sha256": payloadHash,
    Authorization: `AWS4-HMAC-SHA256 Credential=${env.AWS_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (contentType) headers["content-type"] = contentType;

  return { url: targetUrl, headers };
}

export async function storeMediaBuffer(
  buffer: Buffer,
  storageKey: string,
  mimeType: string
): Promise<{ storageProvider: "local" | "s3"; publicExternalUrl?: string }> {
  if (isS3Configured()) {
    const payloadHash = crypto.createHash("sha256").update(buffer).digest("hex");
    const signed = signS3Request("PUT", storageKey, payloadHash, mimeType);
    const res = await fetch(signed.url, {
      method: "PUT",
      headers: signed.headers,
      body: new Uint8Array(buffer),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      throw new AppError(`Object storage upload failed (HTTP ${res.status})`, 502, "STORAGE_UPLOAD_FAILED");
    }
    const publicExternalUrl = env.MEDIA_PUBLIC_BASE_URL
      ? `${env.MEDIA_PUBLIC_BASE_URL.replace(/\/+$/, "")}/${storageKey}`
      : undefined;
    return { storageProvider: "s3", publicExternalUrl };
  }

  const targetPath = path.resolve(getLocalStorageRoot(), storageKey);
  if (!targetPath.startsWith(getLocalStorageRoot())) {
    throw new AppError("Invalid storage key path", 400, "INVALID_STORAGE_KEY");
  }
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, buffer);
  return { storageProvider: "local" };
}

export async function loadMediaBuffer(
  storageProvider: "local" | "s3" | "external",
  storageKey: string
): Promise<Buffer | null> {
  if (storageProvider === "s3" && isS3Configured()) {
    const emptyHash = crypto.createHash("sha256").update("").digest("hex");
    const signed = signS3Request("GET", storageKey, emptyHash);
    const res = await fetch(signed.url, {
      method: "GET",
      headers: signed.headers,
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  if (storageProvider === "local") {
    const targetPath = path.resolve(getLocalStorageRoot(), storageKey);
    if (!targetPath.startsWith(getLocalStorageRoot())) return null;
    try {
      return await fs.readFile(targetPath);
    } catch {
      return null;
    }
  }

  return null;
}

export async function removeMediaBinary(
  storageProvider: "local" | "s3" | "external",
  storageKey: string
): Promise<void> {
  if (storageProvider === "s3" && isS3Configured()) {
    const emptyHash = crypto.createHash("sha256").update("").digest("hex");
    const signed = signS3Request("DELETE", storageKey, emptyHash);
    await fetch(signed.url, {
      method: "DELETE",
      headers: signed.headers,
      signal: AbortSignal.timeout(10_000),
    }).catch(() => undefined);
    return;
  }

  if (storageProvider === "local") {
    const targetPath = path.resolve(getLocalStorageRoot(), storageKey);
    if (targetPath.startsWith(getLocalStorageRoot())) {
      await fs.unlink(targetPath).catch(() => undefined);
    }
  }
}

export async function sendCmsTransactionalEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<boolean> {
  if (!isEmailConfigured() && env.NODE_ENV !== "production") {
    return false;
  }
  try {
    return await sendEmail(input);
  } catch {
    return false;
  }
}

export async function triggerNextRevalidation(paths: string[]): Promise<void> {
  if (!env.CMS_REVALIDATE_URL || !env.CMS_REVALIDATE_SECRET) return;
  try {
    await fetch(env.CMS_REVALIDATE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-cms-revalidate-secret": env.CMS_REVALIDATE_SECRET,
      },
      body: JSON.stringify({ paths, tags: ["cms"] }),
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    // Non-blocking best-effort cache invalidation
  }
}
