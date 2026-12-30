import { useState, type MouseEvent } from "react";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import {
  currentEmployeeThunk,
  expireAllPasswordsThunk,
} from "@/redux/features/userSlice";

export default function ExpireAllPasswordsButton() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.user.currentEmployee);
  const [open, setOpen] = useState(false);
  const [expiring, setExpiring] = useState(false);

  // Visible to Super Admin only
  if (user?.access_role !== "SUPER_ADMIN") return null;

  const handleExpireAll = async (e: MouseEvent) => {
    e.preventDefault(); // keep the dialog open while the request runs

    try {
      setExpiring(true);
      const { count } = await dispatch(expireAllPasswordsThunk()).unwrap();
      toast.success(`${count} passwords expired successfully`);
      setOpen(false);
      // reload the user so PrivateRoute redirects to the change password page
      await dispatch(currentEmployeeThunk());
    } catch (err: any) {
      toast.error(err || "Failed to expire passwords");
    } finally {
      setExpiring(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(v) => !expiring && setOpen(v)}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" className="h-10 rounded-xl gap-2">
          <KeyRound size={16} />
          Expire All Passwords
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent className="sm:max-w-md rounded-2xl">
        <AlertDialogHeader className="items-center text-center sm:text-center">
          <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
            <KeyRound className="h-7 w-7 text-red-600" />
          </div>
          <AlertDialogTitle>Expire all passwords?</AlertDialogTitle>
          <AlertDialogDescription>
            Every user, including you, will have to create a new password before
            continuing. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="gap-2 sm:justify-center">
          <AlertDialogCancel disabled={expiring}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleExpireAll}
            disabled={expiring}
            className="bg-red-600 text-white hover:bg-red-700"
          >
            {expiring ? "Please wait..." : "Yes, expire all"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
