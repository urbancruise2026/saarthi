import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { GraduationCap, Users } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";

import type {
  TrainingCategory,
  TrainingModule,
} from "@/redux/features/TrainingModule/traininModuleApi";

import { fetchStartDate } from "@/redux/features/TrainingModule/trainingModuleSlice";

import { fetchMyBatch } from "@/redux/features/TrainingBatch/TrainingBatchSlice";
import {
  fetchMyReviews,
  saveTrainingReview,
} from "@/redux/features/TrainingReview/trainingReviewSlice";

import TrainingDateModal from "@/components/training/TrainingDateModal";
import type { Department, SubDepartment } from "@/components/training/types";

import {
  DAY_INFO,
  DAY_INFO_PRESALES,
  type ModuleKey,
} from "@/components/training/constants";

import TrainingPageHeader from "@/components/training/TrainingPageHeader";
import TrainingTable from "@/components/training/TrainingTable";
import ReviewModal from "@/components/training/review/ReviewModal";
import type { ReviewFormValues } from "@/components/training/review/useReviewForm";

import AddModuleModal from "@/components/training/AddModuleModal";
import ModuleListModal from "@/components/training/ModuleListModal";
import TrainingTrackTable from "@/components/training/TrainingTrackTable";
import TrainingTablePreSales from "@/components/training/TrainingTablePreSales";

import AddQuestionsModal from "@/components/training/GoogleMap/AddQuestionsModal";
import BatchIdEmployee from "@/components/training/BatchIdEmployee";

// NEW: Training Test
import AddTestQuestionsModal from "@/components/training/TestModal/AddTestQuestionsModal";
import TestTrackTable from "@/components/training/TestModal/TestTrackTable";

// Renders children on document.body so parent overflow/transform/z-index
// can never clip or hide the modal.
function ModalPortal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}

export default function TrainingManager() {
  const dispatch = useAppDispatch();

  // Redux state
  const { currentEmployee } = useAppSelector((state: any) => state.user);

  const startDate = useAppSelector(
    (state: any) => state.trainingModule.startDate,
  );

  const reviews = useAppSelector((state) => state.trainingReview.reviews);

  // Login user ka batch (store me reducer key: trainingBatch)
  const myBatch = useAppSelector(
    (state: any) => state.trainingBatch?.myBatch ?? null,
  );
  const loadingMyBatch = useAppSelector(
    (state: any) => state.trainingBatch?.loadingMyBatch ?? false,
  );

  // Permissions
  const isSuperAdmin = currentEmployee?.access_role === "SUPER_ADMIN";

  const canAddTrainingModule =
    isSuperAdmin ||
    (currentEmployee?.department_name === "HR" &&
      currentEmployee?.subDepartment_name === "Ops & Admin" &&
      (currentEmployee?.role_name === "Admin Manager" ||
        currentEmployee?.role === "Admin Manager"));

  const canViewTrackTable =
    canAddTrainingModule || currentEmployee?.access_role === "HR";

  // Local states
  const [view, setView] = useState<"main" | "track" | "testtrack">("main");
  const [department, setDepartment] = useState<Department>("");
  const [subDepartment, setSubDepartment] = useState<SubDepartment>("");
  const [activeDay, setActiveDay] = useState<number | null>(null);
  const [showAddModule, setShowAddModule] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [showMapQuery, setShowMapQuery] = useState(false);
  const [showAddTest, setShowAddTest] = useState(false); // NEW
  const [showBatchEmployee, setShowBatchEmployee] = useState(false);

  const [batchChecked, setBatchChecked] = useState(false);

  const [leadModal, setLeadModal] = useState<{
    category: TrainingCategory;
    moduleKey: ModuleKey;
  } | null>(null);

  const hasProgram =
    subDepartment === "presales" || subDepartment === "telesales";

  const canBypassBatch = canViewTrackTable;
  const isBatchChecking = !batchChecked || loadingMyBatch;
  const isBlockedFromPresales =
    subDepartment === "presales" &&
    !canBypassBatch &&
    !isBatchChecking &&
    !myBatch;

  // Fetch reviews
  useEffect(() => {
    if (hasProgram) {
      dispatch(fetchMyReviews(subDepartment));
    }
  }, [dispatch, hasProgram, subDepartment]);

  // Fetch training start date
  useEffect(() => {
    if (hasProgram && department && subDepartment) {
      dispatch(
        fetchStartDate({
          department,
          subDepartment,
        }),
      );
    }
  }, [dispatch, hasProgram, department, subDepartment]);

  // Fetch login user ka batch (batch id, name, employees, start date)
  useEffect(() => {
    if (!(hasProgram && department && subDepartment)) return;

    let cancelled = false;
    setBatchChecked(false);

    dispatch(fetchMyBatch({ department, subDepartment })).finally(() => {
      if (!cancelled) setBatchChecked(true);
    });

    return () => {
      cancelled = true;
    };
  }, [dispatch, hasProgram, department, subDepartment]);

  // Save review
  const saveReview = async (day: number, values: ReviewFormValues) => {
    await dispatch(
      saveTrainingReview({
        department,
        subDepartment,
        day,
        moduleName: (subDepartment === "presales"
          ? DAY_INFO_PRESALES
          : DAY_INFO)[day].module,
        ...values,
      }),
    ).unwrap();

    setActiveDay(null);
  };

  // Module uploaded
  const handleModuleUploaded = (m: TrainingModule) => {
    setDepartment(m.department as Department);
    setSubDepartment(m.subDepartment as SubDepartment);
    setShowAddModule(false);

    if (m.moduleKey) {
      setLeadModal({
        category: m.category,
        moduleKey: m.moduleKey,
      });
    }
  };

  // Training date saved
  const handleDateSaved = (d: Department, s: SubDepartment) => {
    setDepartment(d);
    setSubDepartment(s);
    setShowDateModal(false);

    dispatch(
      fetchStartDate({
        department: d,
        subDepartment: s,
      }),
    );
    dispatch(
      fetchMyBatch({
        department: d,
        subDepartment: s,
      }),
    );
  };

  // Department change
  const handleDepartmentChange = (value: Department) => {
    setDepartment(value);
    setSubDepartment("");
  };

  return (
    <div className="flex h-[calc(100vh-64px)] flex-col gap-2 overflow-hidden bg-white px-2 pb-2 pt-0 md:px-3 md:pb-3 md:pt-0">
      {/* HEADER */}
      <div className="shrink-0">
        <TrainingPageHeader
          department={department}
          subDepartment={subDepartment}
          onDepartmentChange={handleDepartmentChange}
          onSubDepartmentChange={setSubDepartment}
          onAdd={() => {
            console.log("Add Training Module clicked");
            setShowAddModule(true);
          }}
          onAddDate={() => setShowDateModal(true)}
          onAddMapQuery={() => setShowMapQuery(true)}
          onAddBatchEmployee={() => setShowBatchEmployee(true)}
          onAddTest={() => setShowAddTest(true)}
          showAdd={canAddTrainingModule}
          showAddDate={canAddTrainingModule}
          showAddMapQuery={canAddTrainingModule}
          showAddBatchEmployee={canAddTrainingModule}
          showAddTest={canAddTrainingModule}
          showTrack={canViewTrackTable}
          onTrack={() =>
            setView((prev) => (prev === "track" ? "main" : "track"))
          }
          showTestTrack={canViewTrackTable}
          onTestTrack={() =>
            setView((prev) => (prev === "testtrack" ? "main" : "testtrack"))
          }
        />
      </div>

      {/* MAIN CONTENT */}
      <div className="flex min-h-0 flex-1 flex-col">
        {view === "testtrack" ? (
          <div className="min-h-0 flex-1 overflow-auto">
            <TestTrackTable />
          </div>
        ) : view === "track" ? (
          <div className="min-h-0 flex-1 overflow-auto">
            <TrainingTrackTable />
          </div>
        ) : (
          <>
            {/* SELECT DEPARTMENT */}
            {!department && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
                <GraduationCap
                  size={40}
                  className="mx-auto mb-4 text-green-600"
                />
                <h3 className="text-lg font-bold text-slate-800">
                  Select Department
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Select a department and sub department to view the training
                  schedule.
                </p>
              </div>
            )}

            {/* SELECT SUB DEPARTMENT */}
            {department === "sales" && !subDepartment && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
                <Users size={35} className="mx-auto mb-3 text-green-600" />
                <h3 className="font-bold text-slate-800">
                  Select Sub Department
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Choose Pre-Sales or Tele-Sales to view the training program.
                </p>
              </div>
            )}

            {/* TRAINING TABLES */}
            {hasProgram &&
              (subDepartment === "presales" ? (
                !canBypassBatch && isBatchChecking ? (
                  <div className="p-10 text-center text-lg font-bold text-slate-600">
                    Loading...
                  </div>
                ) : isBlockedFromPresales ? (
                  <div className="rounded-xl border border-dashed border-red-300 bg-red-50 px-5 py-16 text-center">
                    <Users size={40} className="mx-auto mb-4 text-red-500" />
                    <h3 className="text-lg font-bold text-red-700">
                      Access Not Allowed
                    </h3>
                    <p className="mt-2 text-sm text-red-600">
                      Aap kisi Pre-Sales batch me assign nahi ho. Apne HR se
                      baat karein.
                    </p>
                  </div>
                ) : (
                  <TrainingTablePreSales
                    subDepartment={subDepartment}
                    reviews={reviews}
                    startDate={startDate}
                    onOpenReview={setActiveDay}
                    onOpenLead={(category, moduleKey) =>
                      setLeadModal({ category, moduleKey })
                    }
                  />
                )
              ) : (
                <TrainingTable
                  subDepartment={subDepartment}
                  reviews={reviews}
                  startDate={startDate}
                  onOpenReview={setActiveDay}
                  onOpenLead={(category, moduleKey) =>
                    setLeadModal({ category, moduleKey })
                  }
                />
              ))}
          </>
        )}
      </div>

      {/* REVIEW MODAL */}
      {activeDay !== null && (
        <ModalPortal>
          <ReviewModal
            key={activeDay}
            day={activeDay}
            initial={reviews[activeDay]}
            onSave={saveReview}
            onClose={() => setActiveDay(null)}
          />
        </ModalPortal>
      )}

      {/* ADD MODULE MODAL */}
      {showAddModule && (
        <ModalPortal>
          <AddModuleModal
            defaultDepartment={department}
            defaultSubDepartment={subDepartment}
            defaultCategory="lead_video"
            onUploaded={handleModuleUploaded}
            onClose={() => setShowAddModule(false)}
          />
        </ModalPortal>
      )}

      {/* TRAINING DATE MODAL */}
      {showDateModal && (
        <ModalPortal>
          <TrainingDateModal
            defaultDepartment={department}
            defaultSubDepartment={subDepartment}
            onSaved={handleDateSaved}
            onClose={() => setShowDateModal(false)}
          />
        </ModalPortal>
      )}

      {/* GOOGLE MAP QUESTIONS MODAL */}
      {showMapQuery && (
        <ModalPortal>
          <AddQuestionsModal
            open={showMapQuery}
            onClose={() => setShowMapQuery(false)}
            departments={[{ value: "sales", label: "Sales" }]}
            subDepartments={{
              sales: [
                { value: "presales", label: "Pre-Sales" },
                { value: "telesales", label: "Tele-Sales" },
              ],
            }}
            modules={[{ value: "google_maps", label: "Google Maps" }]}
          />
        </ModalPortal>
      )}

      {/* ADD TEST QUESTIONS MODAL (Test 1 / Test 2) */}
      {showAddTest && (
        <ModalPortal>
          <AddTestQuestionsModal
            open={showAddTest}
            onClose={() => setShowAddTest(false)}
          />
        </ModalPortal>
      )}

      {/* BATCH EMPLOYEE MODAL */}
      {showBatchEmployee && (
        <ModalPortal>
          <BatchIdEmployee
            department={department}
            subDepartment={subDepartment}
            onClose={() => setShowBatchEmployee(false)}
          />
        </ModalPortal>
      )}

      {/* MODULE LIST MODAL */}
      {leadModal && department && subDepartment && (
        <ModalPortal>
          <ModuleListModal
            department={department}
            subDepartment={subDepartment}
            category={leadModal.category}
            moduleKey={leadModal.moduleKey}
            onClose={() => setLeadModal(null)}
          />
        </ModalPortal>
      )}
    </div>
  );
}
