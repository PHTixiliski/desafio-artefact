import Link from "next/link";
export default function NotFound() {
  return (
    <div className="empty-state">
      <p className="eyebrow">PAGE NOT FOUND</p>
      <h1>
        We couldn’t find that<span className="title-dot">.</span>
      </h1>
      <p>The task may have been deleted, or the address is incorrect.</p>
      <Link className="button primary" href="/">
        Back to tasks
      </Link>
    </div>
  );
}
