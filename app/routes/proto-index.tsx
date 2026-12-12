import { PROTOS, PROTO_SUMMARY, PROTO_TITLE } from "~/proto/list";

export function meta() {
  return [{ title: "3D 捲動原型" }, { name: "robots", content: "noindex" }];
}

/** Lists the scroll-driven 3D prototypes (dev branch only; see app/proto/list.ts). */
export default function ProtoIndex() {
  return (
    <main className="proto-list">
      <h1>3D 捲動原型</h1>
      <p>三種用捲動帶動 3D 的方式，都是粗略版本，用手機滑滑看哪一種有感覺。</p>
      <ol>
        {PROTOS.map((name) => (
          <li key={name}>
            <a href={`/proto/${name}/`}>{PROTO_TITLE[name]}</a>
            <p>{PROTO_SUMMARY[name]}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
