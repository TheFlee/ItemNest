interface PhotoCreditProps {
  place: string;
  author: string;
  page: string;
}

/** Shown on the photo itself, because its license asks for the author to be named. */
export default function PhotoCredit({ place, author, page }: PhotoCreditProps) {
  return (
    <p className="text-xs text-white/85">
      {place}.{" "}
      <a href={page} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">
        <bdi>{author}</bdi>
      </a>
      ,{" "}
      <a
        href="https://creativecommons.org/licenses/by-sa/4.0"
        target="_blank"
        rel="noreferrer"
        className="hover:text-white hover:underline"
      >
        CC BY-SA 4.0
      </a>
    </p>
  );
}
