import type { PropsWithChildren } from 'react';

type MacWindowProps = PropsWithChildren<{
  title: string;
}>;

export function MacWindow({ children, title }: MacWindowProps) {
  return (
    <section className="window">
      <div className="titlebar">
        <div className="traffic" aria-hidden="true">
          <span className="close" />
          <span className="minimize" />
          <span className="zoom" />
        </div>
        <div className="title">{title}</div>
      </div>
      <div className="content">{children}</div>
    </section>
  );
}
