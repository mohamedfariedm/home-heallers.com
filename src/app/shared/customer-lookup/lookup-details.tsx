import { Fragment } from 'react';

/** Parts of a record on one line. Each keeps its own direction, so Arabic names don't reorder numbers. */
export default function LookupDetails({
  parts,
}: {
  parts: (string | null | undefined)[];
}) {
  return (
    <>
      {parts.filter(Boolean).map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? ' · ' : null}
          <bdi>{part}</bdi>
        </Fragment>
      ))}
    </>
  );
}
