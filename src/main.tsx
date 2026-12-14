import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import InteractiveDotField from "./components/InteractiveDotField";
import "./style.css";

const copy = {
  en: { title: "Make your work the focus.", intro: "A lightweight portfolio starter for visual creators.", work: "Selected work", projects: [["Scene study", "Show a project and explain what you built."], ["Film study", "Introduce a shot, a short film, or an animation workflow."]] },
  ja: { title: "作品を、ページの主役に。", intro: "映像やデザインのための軽量なポートフォリオテンプレート。", work: "作品一覧", projects: [["シーン制作", "制作したシーンと担当範囲を紹介します。"], ["映像制作", "短編映像やアニメーションの制作過程を紹介します。"]] },
  zh: { title: "让作品成为主角。", intro: "面向视觉创作者的轻量作品集模板。", work: "精选作品", projects: [["场景练习", "介绍你的场景和具体负责的部分。"], ["影像练习", "展示短片、动画或制作流程。"]] },
} as const;
type Language = keyof typeof copy;
function App() {
  const [lang, setLang] = useState<Language>("en");
  const t = copy[lang];
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <main>
    <header className="hero">
      <InteractiveDotField />
      <nav aria-label="Language">{(["en", "ja", "zh"] as const).map(key => <button key={key} type="button" aria-pressed={key === lang} onClick={() => setLang(key)}>{({en:"EN",ja:"日本語",zh:"中文"})[key]}</button>)}</nav>
      <p className="eyebrow">PORTFOLIO STARTER</p>
      <h1>{t.title}</h1><p className="intro">{t.intro}</p>
      <a href="#work">{t.work} ↓</a>
    </header>
    <section id="work"><h2>{t.work}</h2><div className="cards">{t.projects.map(([name, summary], i) => <article key={name}><span className="number" aria-hidden="true">0{i+1}</span><h3>{name}</h3><p>{summary}</p></article>)}</div></section>
  </main>;
}
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
