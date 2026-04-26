import { DsaForm } from "@/components/DsaForm";
import { DsaTable } from "@/components/DsaTable";

export default function DsaLog() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-semibold">DSA Practice Log</h2>
        <p className="text-sm text-muted-foreground">
          Track every problem you solve, with topic, difficulty, and confidence.
        </p>
      </div>
      <DsaForm />
      <DsaTable />
    </div>
  );
}
