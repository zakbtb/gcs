"use client";

import { useActionState } from "react";
import { Loader2, Upload } from "lucide-react";
import { importerStockTilko } from "../actions";

export function FormImport() {
  const [etat, action, enCours] = useActionState(importerStockTilko, {});
  return (
    <form action={action} className="space-y-3">
      <label htmlFor="fichier" className="field-label">Fichier exporté depuis Tilko (CSV ou Excel .xlsx)</label>
      <input id="fichier" name="fichier" type="file" required accept=".csv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="field file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white" aria-invalid={Boolean(etat.erreur)} aria-describedby={etat.erreur ? "import-err" : undefined} />
      <button className="btn-dark" disabled={enCours}>
        {enCours ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Upload className="size-5" aria-hidden />} Mettre à jour le stock
      </button>
      {etat.erreur && <p id="import-err" role="alert" className="field-error">{etat.erreur}</p>}
      {etat.ok && <p role="status" className="rounded-2xl bg-success-soft p-3 text-sm font-medium text-success">{etat.ok}</p>}
    </form>
  );
}
