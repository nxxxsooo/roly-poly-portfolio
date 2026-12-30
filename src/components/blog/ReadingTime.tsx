export function ReadingTime({ minutes }: { minutes: { en: number; zh: number } }) {
  return (
    <>
      <span data-lang="en">{minutes.en} min read</span>
      <span data-lang="zh" lang="zh-CN">
        约 {minutes.zh} 分钟读完
      </span>
    </>
  );
}
