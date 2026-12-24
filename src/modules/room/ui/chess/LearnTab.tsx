import { chess } from "@/modules/assets";
import { plain, primary } from "./parts";

const { useChessStore, LESSONS } = chess;

/** Short lessons, tried out on the real board. */
export function LearnTab() {
  const lesson = useChessStore((s) => s.lesson);
  return lesson ? <Step /> : <List />;
}

function List() {
  const done = useChessStore((s) => s.lessonsDone);
  const open = useChessStore((s) => s.openLesson);
  const busy = useChessStore((s) => s.activity === "game" && s.started && !s.result.over && s.line.length > 1);
  return (
    <>
      <p className="text-[17px] leading-snug font-semibold text-[#3f3f45]">Learn the rules</p>
      <p className="mt-0.5 text-[13px]">Try each one on the board. {busy ? "Starting a lesson clears our game." : ""}</p>
      <ol className="mt-3 grid grid-cols-2 gap-1.5">
        {LESSONS.map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => open(l.id)} className={`${plain} flex w-full items-center justify-between gap-2 text-left`}>
              {l.title}
              {done.includes(l.id) && (
                <span className="text-[#a85f00]">
                  <span aria-hidden>✓</span>
                  <span className="sr-only">done</span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

function Step() {
  const s = useChessStore();
  const { id, step: index, status, answer, stars } = s.lesson!;
  const lesson = chess.lessonOf(id)!;
  const step = lesson.steps[index];
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];
  const done = status === "done";
  return (
    <>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[17px] font-semibold text-[#3f3f45]">{lesson.title}</h3>
        {lesson.steps.length > 1 && (
          <span className="text-[13px]">
            {index + 1} of {lesson.steps.length}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#3f3f45]">{step.text}</p>
      {step.stars && !done && (
        <p className="mt-1 text-[13px]">
          Stars: {stars.length} of {step.stars.length}
        </p>
      )}
      {step.ask && (
        <div className="mt-3 grid gap-1.5">
          {step.ask.options.map((option, i) => (
            <button key={option} type="button" disabled={done} onClick={() => s.answer(i)} className={answer === i && done ? primary : plain}>
              {option}
            </button>
          ))}
        </div>
      )}
      <div aria-live="polite" className="mt-3">
        {status === "retry" && <p className="rounded-[4px] bg-[#fff1d6] px-3 py-2 text-[14px] text-[#6b3d00] ring-1 ring-[#e9b65e]">{step.retry ?? (step.ask ? "Not quite. Is the king attacked?" : "Not that one. Try again.")}</p>}
        {done && (
          <p className="rounded-[4px] bg-[#e6f5e9] px-3 py-2 text-[14px] text-[#1f5a30] ring-1 ring-[#8ccf9c]">
            {step.ask ? `${step.ask.why} ` : ""}
            {step.done}
          </p>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <button type="button" className={plain} onClick={s.clear}>
          All lessons
        </button>
        {done && index + 1 < lesson.steps.length ? (
          <button type="button" className={primary} onClick={() => s.openLesson(id, index + 1)}>
            Next step
          </button>
        ) : done && next ? (
          <button type="button" className={primary} onClick={() => s.openLesson(next.id)}>
            Next: {next.title}
          </button>
        ) : (
          <button type="button" className={plain} onClick={() => s.openLesson(id, index)}>
            Start again
          </button>
        )}
      </div>
    </>
  );
}
