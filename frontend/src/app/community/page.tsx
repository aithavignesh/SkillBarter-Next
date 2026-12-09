"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import { AppPageShell } from "../../components/ui/AppPageShell";
import { CommunityPostDto } from "@skillbarter/shared";
import { MessageSquare, Plus, Trash2, Tag, AlertCircle, Compass, Users, Sparkles, ArrowRight } from "lucide-react";

export default function CommunityPage() {
  const { user, loading: authLoading } = useAuth();
  const dialogRef = useRef<HTMLDivElement>(null);
  const createPostTriggerRef = useRef<HTMLButtonElement>(null);
  const verificationTriggerRef = useRef<HTMLAnchorElement>(null);
  const [posts, setPosts] = useState<CommunityPostDto[]>([]);
  const [loading, setLoading] = useState(true);

  // New post modal state
  const [showModal, setShowModal] = useState(false);
  const [showSignInPrompt, setShowSignInPrompt] = useState(false);
  const [showVerificationPrompt, setShowVerificationPrompt] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPosts = async () => {
    try {
      const data = await api.community.listPosts(1);
      setPosts(data);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  useEffect(() => {
    if (authLoading) return;
    const action = new URLSearchParams(window.location.search).get("action");
    if (action !== "create") return;

    if (!user) setShowSignInPrompt(true);
    else if (!user.isEmailVerified) setShowVerificationPrompt(true);
    else setShowModal(true);
    window.history.replaceState(null, "", "/community");
  }, [authLoading, user]);

  const dialogOpen = showModal || showSignInPrompt || showVerificationPrompt;

  useEffect(() => {
    if (!dialogOpen) return;

    const getFocusable = () => Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href], select:not([disabled])") ?? []
    );

    getFocusable()[0]?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowModal(false);
        setShowSignInPrompt(false);
        setShowVerificationPrompt(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const createPostTrigger = createPostTriggerRef.current;
    const verificationTrigger = verificationTriggerRef.current;

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (createPostTrigger) createPostTrigger.focus();
      else verificationTrigger?.focus();
    };
  }, [dialogOpen]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    try {
      await api.community.createPost({ title, content, tags });
      setShowModal(false);
      setTitle("");
      setContent("");
      setTagsInput("");
      await fetchPosts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create post");
    } finally {
      setCreating(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!confirm("Delete this community post?")) return;
    try {
      await api.community.deletePost(id);
      await fetchPosts();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete post");
    }
  };

  return (
    <AppPageShell
      eyebrow="Open Knowledge Forum"
      title="Community Feed"
      description="Share learning milestones, exchange study roadmaps, and connect with fellow members."
      icon={<MessageSquare className="h-3.5 w-3.5" />}
      actions={user ? (user.isEmailVerified ? <button ref={createPostTriggerRef} type="button" aria-haspopup="dialog" aria-controls={showModal ? "create-post-dialog" : undefined} onClick={() => setShowModal(true)} className="sb-button-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"><Plus className="h-4 w-4" /> Share a Post</button> : <Link ref={verificationTriggerRef} href="/verify-email" className="sb-button-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs">Verify email to post</Link>) : undefined}
    >
      <div className="space-y-8">
      {/* Bhuvan's Community Quick Pathways */}
      <div className="grid gap-4 md:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
          <Compass aria-hidden="true" className="h-5 w-5 text-[#d31d24]" />
          <h2 className="mt-3 text-base font-bold text-[#17233b] dark:text-[#f2f5f8]">Find learning partners</h2>
          <p className="mt-1 text-xs leading-5 text-[#556277] dark:text-[#c3ccd7]">
            Find peers who can teach what you want to learn and discover students who can learn from you.
          </p>
          <Link
            href="/discover"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#d31d24] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2"
          >
            Discover <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
          <Sparkles aria-hidden="true" className="h-5 w-5 text-[#d31d24]" />
          <h2 className="mt-3 text-base font-bold text-[#17233b] dark:text-[#f2f5f8]">Run a learning session</h2>
          <p className="mt-1 text-xs leading-5 text-[#556277] dark:text-[#c3ccd7]">
            Host a focused peer-learning session around a skill you can teach. Keep it practical and useful.
          </p>
          <Link
            href="/workshops/create-workshop"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#17233b] hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:border-[#354050] dark:text-[#f2f5f8] dark:hover:bg-[#202733]"
          >
            Create learning session
          </Link>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
          <Users aria-hidden="true" className="h-5 w-5 text-[#d31d24]" />
          <h2 className="mt-3 text-base font-bold text-[#17233b] dark:text-[#f2f5f8]">Build your learning network</h2>
          <p className="mt-1 text-xs leading-5 text-[#556277] dark:text-[#c3ccd7]">
            Meet peers around shared skills, projects and career goals across SkillBarter.
          </p>
          <Link
            href="/connections"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#17233b] hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:border-[#354050] dark:text-[#f2f5f8] dark:hover:bg-[#202733]"
          >
            View connections
          </Link>
        </section>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm text-slate-500">Loading community discussions...</div>
      ) : posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <MessageSquare className="mx-auto h-10 w-10 text-slate-400 mb-2" />
          <h3 className="text-base font-bold text-slate-900">No posts yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Be the first to share an exchange tip or ask a study question!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((p) => {
            const canDelete = user && (user.id === p.authorId || user.role === "admin");
            return (
              <div
                key={p.id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 font-bold text-red-700 text-xs">
                      {p.authorName?.charAt(0).toUpperCase() || "M"}
                    </div>
                    <div>
                      <Link
                        href={`/profile/${p.authorId}`}
                        className="font-bold text-sm text-slate-900 hover:text-red-600"
                      >
                        {p.authorName || "Member"}
                      </Link>
                      <span className="text-[11px] text-slate-400 block">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(p.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      title="Delete post"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                    {p.content}
                  </p>
                </div>

                {p.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                    {p.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600"
                      >
                        <Tag className="h-2.5 w-2.5 text-slate-400" /> #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* New Post Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div id="create-post-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="create-post-heading" className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl space-y-4">
            <h3 id="create-post-heading" className="text-xl font-bold text-slate-900">Create Community Post</h3>

            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-4 text-xs text-rose-700 border border-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label htmlFor="create-post-title" className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                  Title
                </label>
                <input
                  id="create-post-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Best resources for learning Next.js App Router"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="create-post-content" className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                  Content
                </label>
                <textarea
                  id="create-post-content"
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Share your thoughts, advice, or questions with the community..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="create-post-tags" className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                  Tags (comma separated)
                </label>
                <input
                  id="create-post-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="react, typescript, beginner-tips"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                >
                  {creating ? "Posting..." : "Publish Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showSignInPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="create-post-sign-in-heading" className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <h3 id="create-post-sign-in-heading" className="text-lg font-bold text-slate-900">Sign in to create a post</h3>
            <p className="text-sm leading-6 text-slate-600">Sign in to share a learning milestone or start a community discussion.</p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowSignInPrompt(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700">Close</button>
              <Link href="/login" className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2">Sign in</Link>
            </div>
          </div>
        </div>
      )}
      {showVerificationPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="create-post-verification-heading" className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <h3 id="create-post-verification-heading" className="text-lg font-bold text-slate-900">Verify your email to create a post</h3>
            <p className="text-sm leading-6 text-slate-600">Your profile is saved. Verify your email address to unlock community posting.</p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowVerificationPrompt(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700">Close</button>
              <Link href="/verify-email" className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2">Verify email</Link>
            </div>
          </div>
        </div>
      )}
    </div>
    </AppPageShell>
  );
}
