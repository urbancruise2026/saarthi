// ---------- Asset Management ----------
export type AssetStatus = "assigned" | "available" | "maintenance";

export type AssetFormData = {
  name: string;
  category: string;
  serial: string;
  status: AssetStatus;
  assignedTo: string;
  purchaseDate: string;
  value: string;
  seller: string;
  invoiceNo: string;
  department: string;
  warrantyTill: string;
  remarks: string;
};

export type AddAssetModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: AssetFormData) => void;
  employees: { id: string; name: string }[];
};

export type Asset = {
  id: string;
  name: string;
  category: string;
  serial: string;
  status: AssetStatus;
  assignedTo: string | null; // employee id
  purchaseDate: string; // YYYY-MM-DD
  value: number;
  seller: string;
  invoiceNo: string;
  department: string;
  warrantyTill: string;
  remarks: string;
  branch?: string;
  condition?: string;
  assignedDate?: string;
};
