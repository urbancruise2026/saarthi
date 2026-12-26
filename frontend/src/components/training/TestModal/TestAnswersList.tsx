import { CheckCircle2, XCircle } from "lucide-react";
import type { TestAnswerItem } from "@/redux/features/TrainingTest/trainingTestApi";

export default function TestAnswersList({
  answers,
}: {
  answers: TestAnswerItem[];
}) {
  if (!answers || answers.length === 0)
    return (
      <p className="py-2 text-center text-sm text-slate-500">
        Koi answer submit nahi hua.
      </p>
    );

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {answers.map((a, i) => {
        const correct = a.is_correct === 1;
        return (
          <div
            key={a.question_id ?? i}
            className={`flex flex-col rounded-lg border p-3 ${
              correct
                ? "border-green-200 bg-green-50"
                : "border-red-200 bg-red-50"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="break-words text-sm font-bold text-slate-800">
                {i + 1}. {a.question}
              </p>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  correct
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {correct ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                {correct ? "Right" : "Wrong"}
              </span>
            </div>

            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">
              <span className="font-semibold">Answer: </span>
              {a.answer || <span className="text-slate-400">(blank)</span>}
            </p>

            {!correct && (
              <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-green-800">
                <span className="font-semibold">Sahi answer: </span>
                {a.correct_answer ?? "-"}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
