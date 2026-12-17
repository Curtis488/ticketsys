// The title and one-line description at the top of a page.
export default function PageHead({ title, text }) {
  return (
    <div className="page-head">
      <h2>{title}</h2>
      {text && <p className="muted">{text}</p>}
    </div>
  );
}
