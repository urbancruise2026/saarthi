// import { Fragment, useEffect, useState } from "react";
// import { ChevronDown, ChevronRight, RotateCcw } from "lucide-react";
// import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
// import {
//   getAllTestResults,
//   resetTestAttempt,
//   type TestModuleKey,
// } from "@/redux/features/TrainingTest/trainingTestSlice";

// const DEPARTMENT = "sales";

// const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
//   in_progress: { text: "In Progress", cls: "bg-amber-100 text-amber-800" },
//   submitted: { text: "Submitted", cls: "bg-green-100 text-green-800" },
//   auto_submitted: {
//     text: "Auto Submitted",
//     cls: "bg-orange-100 text-orange-800",
//   },
// };

// const fmtDate = (s: string | null) => (s ? new Date(s).toLocaleString() : "-");

// export default function TestTrackTable() {
//   const dispatch = useAppDispatch();
//   const { results, fetchingResults, resultsError } = useAppSelector(
//     (s: any) => s.trainingTest,
//   );

//   const [subDepartment, setSubDepartment] = useState("presales");
//   const [moduleKey, setModuleKey] = useState<TestModuleKey>("test_1");
//   const [openId, setOpenId] = useState<number | null>(null);

//   const load = () =>
//     dispatch(
//       getAllTestResults({ department: DEPARTMENT, subDepartment, moduleKey }),
//     );

//   useEffect(() => {
//     setOpenId(null);
//     load();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [subDepartment, moduleKey]);

//   const handleReset = async (employeeId: number) => {
//     if (
//       !window.confirm(
//         "Is employee ka attempt aur answers delete ho jayenge. Reset karein?",
//       )
//     )
//       return;
//     try {
//       await dispatch(
//         resetTestAttempt({
//           department: DEPARTMENT,
//           subDepartment,
//           moduleKey,
//           employeeId,
//         }),
//       ).unwrap();
//       load();
//     } catch (e) {
//       window.alert(String(e));
//     }
//   };

//   const selectCls =
//     "h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 outline-none focus:border-purple-600";

//   return (
//     <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
//       <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-purple-700 px-5 py-3 text-white">
//         <h2 className="mr-auto text-lg font-black">Training Test Results</h2>
//         <select
//           value={subDepartment}
//           onChange={(e) => setSubDepartment(e.target.value)}
//           className={`${selectCls} text-slate-800`}
//         >
//           <option value="presales">Pre-Sales</option>
//           <option value="telesales">Tele-Sales</option>
//         </select>
//         <select
//           value={moduleKey}
//           onChange={(e) => setModuleKey(e.target.value as TestModuleKey)}
//           className={`${selectCls} text-slate-800`}
//         >
//           <option value="test_1">Test 1</option>
//           <option value="test_2">Test 2</option>
//         </select>
//       </div>

//       {fetchingResults ? (
//         <p className="p-10 text-center font-bold text-slate-500">Loading...</p>
//       ) : resultsError ? (
//         <p className="p-10 text-center font-bold text-red-600">
//           {resultsError}
//         </p>
//       ) : results.length === 0 ? (
//         <p className="p-10 text-center font-bold text-slate-500">
//           Is test ko abhi kisi ne start nahi kiya.
//         </p>
//       ) : (
//         <table className="w-full border-collapse text-sm">
//           <thead>
//             <tr className="bg-slate-100 text-left text-slate-700">
//               <th className="w-10 px-3 py-2" />
//               <th className="px-3 py-2">Employee</th>
//               <th className="px-3 py-2">Status</th>
//               <th className="px-3 py-2">Started</th>
//               <th className="px-3 py-2">Submitted</th>
//               <th className="px-3 py-2 text-right">Action</th>
//             </tr>
//           </thead>
//           <tbody>
//             {results.map((r: any) => {
//               const isOpen = openId === r.attempt_id;
//               const st = STATUS_LABEL[r.status] ?? STATUS_LABEL.in_progress;
//               return (
//                 <Fragment key={r.attempt_id}>
//                   <tr className="border-t border-slate-200">
//                     <td className="px-3 py-2">
//                       <button
//                         type="button"
//                         aria-label="Toggle answers"
//                         onClick={() => setOpenId(isOpen ? null : r.attempt_id)}
//                         className="text-slate-600 hover:text-slate-900"
//                       >
//                         {isOpen ? (
//                           <ChevronDown size={16} />
//                         ) : (
//                           <ChevronRight size={16} />
//                         )}
//                       </button>
//                     </td>
//                     <td className="px-3 py-2 font-semibold text-slate-800">
//                       {r.employee_name ?? `Employee #${r.employee_id}`}
//                     </td>
//                     <td className="px-3 py-2">
//                       <span
//                         className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${st.cls}`}
//                       >
//                         {st.text}
//                       </span>
//                     </td>
//                     <td className="px-3 py-2 text-slate-600">
//                       {fmtDate(r.started_at)}
//                     </td>
//                     <td className="px-3 py-2 text-slate-600">
//                       {fmtDate(r.submitted_at)}
//                     </td>
//                     <td className="px-3 py-2 text-right">
//                       <button
//                         type="button"
//                         onClick={() => handleReset(r.employee_id)}
//                         className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-50"
//                       >
//                         <RotateCcw size={13} /> Reset
//                       </button>
//                     </td>
//                   </tr>

//                   {isOpen && (
//                     <tr className="bg-slate-50">
//                       <td />
//                       <td colSpan={5} className="space-y-3 px-3 py-3">
//                         {r.answers.length === 0 ? (
//                           <p className="text-slate-500">
//                             Koi answer submit nahi hua.
//                           </p>
//                         ) : (
//                           r.answers.map((a: any, i: number) => (
//                             <div key={i}>
//                               <p className="font-bold text-slate-800">
//                                 {i + 1}. {a.question}
//                               </p>
//                               <p className="mt-0.5 whitespace-pre-wrap text-slate-700">
//                                 {a.answer || (
//                                   <span className="text-slate-400">
//                                     (blank)
//                                   </span>
//                                 )}
//                               </p>
//                             </div>
//                           ))
//                         )}
//                       </td>
//                     </tr>
//                   )}
//                 </Fragment>
//               );
//             })}
//           </tbody>
//         </table>
//       )}
//     </div>
//   );
// }
