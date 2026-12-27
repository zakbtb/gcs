"use client";
export function BoutonImprimer() {
  return <button type="button" onClick={() => window.print()} className="btn-dark btn-sm">Imprimer</button>;
}
