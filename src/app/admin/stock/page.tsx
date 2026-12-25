import { exigerAdmin } from "@/lib/admin-auth";
import { getCatalogue } from "@/lib/produits";
import { getStockMagasin, pieceEcartee, rapprocher, reconnaitrePieces } from "@/lib/stock-magasin";
import { getTarifs } from "@/lib/tarifs";
import { dateFr } from "@/lib/format";
import { lierStockTilko } from "../actions";
import { Coque } from "../Coque";
import { FormImport } from "./FormImport";

export const dynamic = "force-dynamic";

export default async function StockMagasin() {
  await exigerAdmin();
  const [{ produits }, stock, tarifs] = await Promise.all([getCatalogue(), getStockMagasin(), getTarifs()]);
  const liens = rapprocher(produits, stock);
  const pieces = reconnaitrePieces(stock.lignes, tarifs);
  const nomsRep = Object.fromEntries(Object.entries(tarifs.reparations).map(([id, r]) => [id, r.nom]));
  const ecartees = stock.lignes.map((l) => ({ ligne: l, raison: pieceEcartee(l) })).filter((e) => e.raison && e.ligne.quantite > 0);
  const clesReliees = new Set([...liens.values(), ...pieces.map((p) => p.ligne), ...ecartees.map((e) => e.ligne)].map((l) => l.cle));
  const relies = produits.filter((p) => liens.has(p.id)).sort((a, b) => (b.enMagasin ?? 0) - (a.enMagasin ?? 0));
  const nonRelies = stock.lignes.filter((l) => !clesReliees.has(l.cle) && l.quantite > 0);
  const choixProduits = [...produits].sort((a, b) => Number(b.actif) - Number(a.actif) || a.nom.localeCompare(b.nom, "fr"));

  return (
    <Coque titre="Stock magasin (Tilko)" actif="/admin/stock">
      <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
        <h2 className="text-lg font-semibold">Mettre à jour depuis Tilko</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Dans Tilko, exportez la liste de vos produits avec leur stock, puis déposez le fichier ici. Sur le site, un produit que vous avez en boutique
          s&apos;affiche « Disponible en magasin » ; les autres restent « Sur commande ». À refaire dès que le stock change (le matin, par exemple).
        </p>
        <div className="mt-4"><FormImport /></div>
        <p className="mt-4 text-sm text-muted">
          {stock.majLe ? <>Dernière mise à jour : <strong>{dateFr(stock.majLe, true)}</strong> ({stock.fichier}, {stock.lignes.length} articles).</> : "Aucun stock importé pour l'instant : tout le site est « Sur commande »."}
        </p>
      </section>

      {nonRelies.length > 0 && (
        <section className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-lg font-semibold">En stock dans Tilko, ni produit du site ni pièce reconnue ({nonRelies.length})</h2>
          <p className="mt-1 text-sm text-muted">Le site n&apos;a pas reconnu ces articles. S&apos;ils sont en vente sur le site, choisissez le produit correspondant : le lien est gardé pour les prochains imports.</p>
          <datalist id="produits-site">
            {choixProduits.map((p) => <option key={p.id} value={p.nom} />)}
          </datalist>
          <ul className="mt-4 divide-y divide-line">
            {nonRelies.map((l) => (
              <li key={l.cle} className="flex flex-col gap-2 py-3 lg:flex-row lg:items-center lg:justify-between">
                <p className="text-sm"><strong>{l.libelle}</strong>{l.reference && <span className="text-muted"> · réf. {l.reference}</span>} · <span className="font-semibold">{l.quantite} en stock</span></p>
                <form action={lierStockTilko} className="flex gap-2">
                  <input type="hidden" name="cle" value={l.cle} />
                  <label className="sr-only" htmlFor={`p-${l.cle}`}>Produit du site</label>
                  <input id={`p-${l.cle}`} name="produitNom" list="produits-site" required placeholder="Tapez le nom du produit du site…" className="field max-w-md py-2 text-sm" />
                  <button className="btn-ghost btn-sm">Relier</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-line">
        <h2 className="text-lg font-semibold">Pièces de réparation reconnues ({pieces.filter((p) => p.ligne.quantite > 0).length} en stock)</h2>
        <p className="mt-1 text-sm text-muted">
          Lues dans le nom de la pièce (type, modèle, qualité). Sur le simulateur de prix, une réparation dont la pièce est en stock affiche « Pièce en stock : réparable le jour même »
          et propose un rendez-vous aujourd&apos;hui ; les autres affichent « Pièce sur commande ». Sans mot de qualité, une pièce compte comme Essentiel (LCD, LTPS, batterie standard) ; Soft OLED et haute capacité comptent comme Premium. Hard OLED, SPARK, pièces « à tester » et pièces récupérées ne comptent jamais.
        </p>
        {pieces.length > 0 && (
          <div className="mt-4 max-h-[28rem] overflow-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="sticky top-0 bg-surface text-left text-xs uppercase tracking-wider text-muted">
                <tr><th className="p-3">Pièce Tilko</th><th className="p-3">Modèle</th><th className="p-3">Réparation</th><th className="p-3">Qualité</th><th className="p-3 text-right">Stock</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...pieces].sort((a, b) => b.ligne.quantite - a.ligne.quantite || a.modele.localeCompare(b.modele, "fr", { numeric: true })).map((p) => (
                  <tr key={`${p.ligne.cle}|${p.modeleId}`} className={p.ligne.quantite > 0 ? "" : "text-muted"}>
                    <td className="p-3">{p.ligne.libelle}</td>
                    <td className="p-3">{p.modele}</td>
                    <td className="p-3">{nomsRep[p.reparation] ?? p.reparation}</td>
                    <td className="p-3">{p.qualites.filter(Boolean).join(", ") || "—"}</td>
                    <td className="p-3 text-right font-semibold">{p.ligne.quantite}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {ecartees.length > 0 && (
        <section className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-lg font-semibold">Pièces en stock qui ne comptent pas pour « réparable le jour même » ({ecartees.length})</h2>
          <p className="mt-1 text-sm text-muted">Pour qu&apos;une pièce compte, corrigez son nom dans Tilko (qualité écrite, « à tester » retiré une fois testée), puis refaites l&apos;import.</p>
          <ul className="mt-3 divide-y divide-line text-sm">
            {ecartees.map((e) => (
              <li key={e.ligne.cle} className="flex flex-wrap justify-between gap-2 py-2"><span><strong>{e.ligne.libelle}</strong> · {e.ligne.quantite} en stock</span><span className="text-muted">{e.raison}</span></li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-line">
        <h2 className="text-lg font-semibold">Produits du site reliés à Tilko ({relies.length})</h2>
        {relies.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Aucun pour l&apos;instant.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-surface text-left text-xs uppercase tracking-wider text-muted">
                <tr><th className="p-3">Produit du site</th><th className="p-3">Article Tilko</th><th className="p-3 text-right">En magasin</th><th className="p-3">Sur le site</th><th className="p-3" /></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {relies.map((p) => {
                  const l = liens.get(p.id)!;
                  const q = p.enMagasin ?? 0;
                  return (
                    <tr key={p.id}>
                      <td className="p-3 font-semibold">{p.nom}{!p.actif && <span className="ml-1 font-normal text-muted">(masqué)</span>}</td>
                      <td className="p-3 text-muted">{l.libelle}{l.reference && ` · ${l.reference}`}</td>
                      <td className="p-3 text-right font-semibold">{q}</td>
                      <td className="p-3">{q > 0 ? <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">Disponible en magasin</span> : <span className="rounded-full bg-line px-2.5 py-1 text-xs font-semibold text-muted">Sur commande</span>}</td>
                      <td className="p-3 text-right">
                        <form action={lierStockTilko}>
                          <input type="hidden" name="produitId" value={p.id} />
                          <input type="hidden" name="cle" value={stock.liens[p.id] ? "auto" : ""} />
                          <button className="text-xs font-semibold text-brand underline underline-offset-2">{stock.liens[p.id] ? "Annuler le lien" : "Ce n'est pas le même"}</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Coque>
  );
}
