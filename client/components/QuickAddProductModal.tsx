import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogBody, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { dataManager } from "@/lib/data-manager";

interface QuickAddProductModalProps {
  open: boolean;
  onClose: () => void;
  barcode: string | null;
  onCreated?: (product: { id: string; name: string; price: number; sku: string }) => void;
}

const QuickAddProductModal: React.FC<QuickAddProductModalProps> = ({ open, onClose, barcode, onCreated }) => {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("General");
  const [price, setPrice] = useState<number>(0);

  const canSave = name.trim().length > 0 && price >= 0;

  const handleCreate = () => {
    if (!barcode) return;
    const created = dataManager.addProduct({
      name: name.trim(),
      sku: barcode,
      category: category || "General",
      price,
      cost: price,
      stock: 0,
      lowStockThreshold: 10,
      isActive: true,
      metadata: {}
    } as any);
    onCreated?.({ id: created.id, name: created.name, price: created.price, sku: created.sku });
    onClose();
    setName(""); setCategory("General"); setPrice(0);
  };

  return (
    <Dialog open={open} onOpenChange={(v)=>{ if(!v) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Product</DialogTitle>
          <DialogDescription>Barcode will be saved as SKU for quick scanning.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="space-y-6">
            <div className="space-y-1.5">
              <Label>Barcode/SKU</Label>
              <Input value={barcode || ""} readOnly />
            </div>
            <div className="space-y-1.5">
              <Label>Product Name</Label>
              <Input value={name} onChange={(e)=>setName(e.target.value)} placeholder="e.g., Chocolate Bar" />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Input value={category} onChange={(e)=>setCategory(e.target.value)} placeholder="e.g., Snacks" />
            </div>
            <div className="space-y-1.5">
              <Label>Unit Price (₹)</Label>
              <Input type="number" inputMode="decimal" min={0} step={0.01} value={price} onChange={(e)=>setPrice(Number(e.target.value))} />
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="flex-1 sm:flex-none">Cancel</Button>
          <Button onClick={handleCreate} disabled={!canSave} className="flex-1 sm:flex-none">Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default QuickAddProductModal;
