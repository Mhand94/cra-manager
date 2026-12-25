import path from "node:path";
import { Document, Font, Image, Page, renderToBuffer, StyleSheet, Text, View, Path, Svg } from "@react-pdf/renderer";
import { APP_NAME, LOGO } from "@/assets/logo";
import { eq } from "drizzle-orm";
import { computeTotals, getMinutes, type CraLine } from "@/domain/cra";
import { capitalize, dayOfMonth, formatDate, formatDateTime, formatMonth, formatNumber, weekday, WEEKDAYS_LETTER } from "@/domain/dates";
import { db, type Db } from "../db";
import { client, file, mission } from "../db/schema";
import type { CraSheet } from "../services/cra";
import { getCompany } from "../services/settings";

const font = (name: string) => path.join(process.cwd(), "src", "assets", "fonts", name);
Font.register({
  family: "Inter",
  fonts: [
    { src: font("inter-latin-400-normal.woff"), fontWeight: 400 },
    { src: font("inter-latin-600-normal.woff"), fontWeight: 600 },
  ],
});
Font.register({ family: "Plus Jakarta Sans", src: font("jakarta-latin-600-normal.woff"), fontWeight: 600 });
Font.registerHyphenationCallback((word) => [word]);

const INK = "#181818";
const COAL = "#333330";
const MUTED = "#4b4b4b";
const LINE = "#e0ded9";
const SAND = "#f7f7f5";
const SKY = "#a8eaf3";

const s = StyleSheet.create({
  page: { padding: 28, paddingBottom: 44, fontFamily: "Inter", fontSize: 8, color: INK },
  row: { flexDirection: "row" },
  title: { fontFamily: "Plus Jakarta Sans", fontWeight: 600 },
  muted: { color: MUTED },
  bold: { fontWeight: 600 },
  cell: { width: 17.5, height: 22, borderRightWidth: 0.75, borderColor: LINE, alignItems: "center", justifyContent: "center" },
  labelCell: { width: 168, paddingHorizontal: 6, justifyContent: "center", borderRightWidth: 0.75, borderColor: LINE },
  totalCell: { minWidth: 44, flexGrow: 1, alignItems: "flex-end", justifyContent: "center", paddingRight: 6 },
  gridRow: { flexDirection: "row", borderTopWidth: 0.75, borderColor: LINE, minHeight: 22 },
  box: { flex: 1, borderWidth: 0.75, borderColor: LINE, borderRadius: 6, padding: 10, minHeight: 74 },
});


function Info({ label, children }: { label: string; children: string }) {
  return (
    <View style={{ marginRight: 28, maxWidth: 240 }}>
      <Text style={[s.muted, { marginBottom: 2 }]}>{label}</Text>
      <Text style={[s.bold, { fontSize: 9 }]}>{children}</Text>
    </View>
  );
}

interface DocProps {
  sheet: CraSheet;
  lines: CraLine[];
  company: Awaited<ReturnType<typeof getCompany>>;
  logo: { data: Buffer; format: "png" | "jpg" } | null;
  recipient: { name: string; address: string | null; orders: string[] } | null;
}

function CraDocument({ sheet, lines, company, logo, recipient }: DocProps) {
  const totals = computeTotals(sheet.entries, lines, sheet.days, sheet.notes, sheet.dayMinutes);
  const hours = sheet.unit === "hour";
  const show = (minutes: number) => formatNumber(hours ? minutes / 60 : minutes / sheet.dayMinutes);
  const notes = recipient ? [] : Object.entries(sheet.notes).sort(([a], [b]) => a.localeCompare(b));
  const approved = sheet.status === "approved";
  const offDay = (i: number) => Boolean(sheet.days[i]!.weekend || sheet.days[i]!.holiday);

  return (
    <Document title={`CRA ${formatMonth(sheet.month)} ${sheet.userName}`} author={company.name} language="fr">
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={[s.row, { justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }]}>
          <View>
            <Text style={[s.title, { fontSize: 22 }]}>Compte rendu d’activité</Text>
            <Text style={[s.title, { fontSize: 14, color: COAL, marginTop: 4 }]}>{capitalize(formatMonth(sheet.month))}</Text>
          </View>
          {logo ? (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={logo} style={{ height: 36, maxWidth: 160, objectFit: "contain" }} />
          ) : (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Svg viewBox={LOGO.mark.viewBox} style={{ height: 24, width: 24, marginRight: 6 }}>
                <Path d={LOGO.mark.path} fill={LOGO.color} fillRule="evenodd" />
              </Svg>
              <Text style={[s.title, { fontSize: 15 }]}>{APP_NAME}</Text>
            </View>
          )}
        </View>

        <View style={[s.row, { marginBottom: 14 }]}>
          <Info label="Intervenant">{sheet.userName}</Info>
          {sheet.jobTitle ? <Info label="Fonction">{sheet.jobTitle}</Info> : null}
          {recipient ? <Info label="Client">{recipient.name}</Info> : null}
          {recipient?.orders.length ? <Info label="Bon de commande">{recipient.orders.join(", ")}</Info> : null}
          <Info label="État">
            {approved && sheet.approvedAt ? `Validé le ${formatDateTime(sheet.approvedAt)}` : "Document provisoire, non validé"}
          </Info>
        </View>

        <View style={{ borderWidth: 0.75, borderColor: LINE, borderRadius: 6 }}>
          <View style={[s.row, { minHeight: 26, backgroundColor: SAND }]}>
            <View style={s.labelCell}>
              <Text style={s.muted}>{hours ? "Temps en heures" : "Temps en jours"}</Text>
            </View>
            {sheet.days.map((d, i) => (
              <View key={d.date} style={[s.cell, { height: 26 }, offDay(i) ? { backgroundColor: LINE } : {}]}>
                <Text style={[s.muted, { fontSize: 6 }]}>{WEEKDAYS_LETTER[weekday(d.date)]}</Text>
                <Text style={s.bold}>{dayOfMonth(d.date)}</Text>
              </View>
            ))}
            <View style={s.totalCell}>
              <Text style={s.muted}>Total</Text>
            </View>
          </View>

          {lines.map((line) => (
            <View key={line.key} style={s.gridRow} wrap={false}>
              <View style={[s.labelCell, { paddingVertical: 4 }]}>
                <Text style={s.bold}>{line.label}</Text>
                {recipient ? null : <Text style={[s.muted, { fontSize: 7 }]}>{line.context}</Text>}
              </View>
              {sheet.days.map((d, i) => {
                const m = getMinutes(sheet.entries, line.key, d.date);
                const full = m >= sheet.dayMinutes;
                return (
                  <View key={d.date} style={[s.cell, { height: "100%" }, offDay(i) ? { backgroundColor: LINE } : {}]}>
                    {m > 0 ? (
                      <View
                        style={{
                          width: 14.5, height: 16, borderRadius: 3, justifyContent: "center", alignItems: "center",
                          backgroundColor: full ? COAL : SAND, borderWidth: 0.75, borderColor: COAL,
                        }}
                      >
                        <Text style={{ fontSize: 6.5, color: full ? "#ffffff" : COAL, fontWeight: 600 }}>{show(m)}</Text>
                      </View>
                    ) : null}
                  </View>
                );
              })}
              <View style={s.totalCell}>
                <Text style={[s.bold, { fontSize: 9 }]}>{formatNumber(totals.byLine[line.key] ?? 0)} j</Text>
              </View>
            </View>
          ))}

          {!recipient && totals.absent > 0 ? (
            <View style={s.gridRow} wrap={false}>
              <View style={[s.labelCell, { paddingVertical: 4 }]}>
                <Text style={s.bold}>Absences</Text>
                <Text style={[s.muted, { fontSize: 7 }]}>
                  {[...new Set(sheet.days.flatMap((d) => d.leaves.map((l) => l.label)))].join(", ")}
                </Text>
              </View>
              {sheet.days.map((d, i) => (
                <View key={d.date} style={[s.cell, { height: "100%" }, offDay(i) ? { backgroundColor: LINE } : {}]}>
                  {d.leaveMinutes > 0 ? (
                    <View style={{ width: 14.5, height: 16, borderRadius: 3, backgroundColor: SKY, justifyContent: "center", alignItems: "center" }}>
                      <Text style={{ fontSize: 6.5, fontWeight: 600 }}>{show(d.leaveMinutes)}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
              <View style={s.totalCell}>
                <Text style={[s.bold, { fontSize: 9 }]}>{formatNumber(totals.absent)} j</Text>
              </View>
            </View>
          ) : null}
        </View>

        <View style={[s.row, { marginTop: 12, marginBottom: 14, alignItems: "flex-end" }]} wrap={false}>
          <View style={{ marginRight: 28 }}>
            <Text style={s.muted}>{recipient ? "Total des jours réalisés" : "Jours travaillés"}</Text>
            <Text style={[s.title, { fontSize: 20 }]}>{formatNumber(totals.worked)}</Text>
          </View>
          {recipient ? null : (
            <>
              <Info label="Facturables">{`${formatNumber(totals.billable)} j`}</Info>
              <Info label="Internes">{`${formatNumber(totals.internal)} j`}</Info>
              <Info label="Absences">{`${formatNumber(totals.absent)} j`}</Info>
              <Info label="Jours ouvrés du mois">{`${formatNumber(totals.expected)} j`}</Info>
            </>
          )}
          {hours ? <Info label="Base">{`1 jour = ${formatNumber(sheet.dayMinutes / 60)} h`}</Info> : null}
        </View>

        {!recipient && totals.byClient.length ? (
          <Text style={{ marginBottom: 14 }}>
            {`Jours par client : ${totals.byClient.map((c) => `${c.name} ${formatNumber(c.days)} j`).join(", ")}`}
          </Text>
        ) : null}

        {notes.length || (!recipient && sheet.comment) ? (
          <View style={{ marginBottom: 14 }}>
            <Text style={[s.bold, { marginBottom: 4 }]}>Commentaires</Text>
            {sheet.comment ? <Text style={{ marginBottom: 3 }}>{sheet.comment}</Text> : null}
            {notes.map(([date, text]) => (
              <Text key={date} style={{ marginBottom: 2 }}>
                {formatDate(date)} : {text}
              </Text>
            ))}
          </View>
        ) : null}

        <View style={s.row} wrap={false}>
          <View style={[s.box, { marginRight: 10 }]}>
            <Text style={s.muted}>L’intervenant</Text>
            {sheet.signedName && sheet.signedAt ? (
              <>
                <Text style={[s.title, { fontSize: 15, marginTop: 6 }]}>{sheet.signedName}</Text>
                <Text style={[s.muted, { marginTop: 4, fontSize: 7 }]}>Signé électroniquement le {formatDateTime(sheet.signedAt)}</Text>
              </>
            ) : (
              <Text style={[s.muted, { marginTop: 6 }]}>Non signé</Text>
            )}
          </View>
          <View style={[s.box, recipient ? { marginRight: 10 } : {}]}>
            <Text style={s.muted}>{company.name}</Text>
            {approved && sheet.approvedByName && sheet.approvedAt ? (
              <>
                <Text style={[s.title, { fontSize: 15, marginTop: 6 }]}>{sheet.approvedByName}</Text>
                <Text style={[s.muted, { marginTop: 4, fontSize: 7 }]}>Validé le {formatDateTime(sheet.approvedAt)}</Text>
              </>
            ) : (
              <Text style={[s.muted, { marginTop: 6 }]}>En attente de validation</Text>
            )}
          </View>
          {recipient ? (
            <View style={s.box}>
              <Text style={s.muted}>{recipient.name}</Text>
              <Text style={[s.muted, { marginTop: 4, fontSize: 7 }]}>Nom, date et signature</Text>
            </View>
          ) : null}
        </View>

        <View fixed style={[s.row, { position: "absolute", bottom: 20, left: 28, right: 28, justifyContent: "space-between" }]}>
          <Text style={[s.muted, { fontSize: 6.5, maxWidth: 680 }]}>
            {[company.name, company.address, company.siren && `SIREN ${company.siren}`, company.vatNumber && `TVA ${company.vatNumber}`, company.legalMentions]
              .filter(Boolean)
              .join(", ")}
          </Text>
          <Text style={[s.muted, { fontSize: 6.5 }]} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

/** PDF complet (interne), ou limité aux missions d'un client : ni absences, ni autres clients, ni TJM. */
export async function renderCraPdf(sheet: CraSheet, clientId: string | null, d: Db = db): Promise<Buffer> {
  const company = await getCompany(d);
  const used = sheet.lines.filter((l) => Object.keys(sheet.entries[l.key] ?? {}).length > 0);
  const lines = clientId ? used.filter((l) => l.clientId === clientId) : used;

  let recipient: DocProps["recipient"] = null;
  if (clientId) {
    const [c] = await d.select().from(client).where(eq(client.id, clientId));
    if (!c) throw new Error("Client introuvable.");
    const missions = await d.select().from(mission).where(eq(mission.clientId, clientId));
    const keys = new Set(lines.map((l) => l.key));
    recipient = {
      name: c.name,
      address: c.address,
      orders: missions.filter((m) => keys.has(`m:${m.id}`) && m.purchaseOrder).map((m) => m.purchaseOrder!),
    };
  }
  const [logo] = company.logoFileId ? await d.select().from(file).where(eq(file.id, company.logoFileId)) : [];
  return renderToBuffer(
    <CraDocument
      sheet={sheet}
      lines={lines}
      company={company}
      logo={logo ? { data: logo.data, format: logo.mime === "image/png" ? "png" : "jpg" } : null}
      recipient={recipient}
    />,
  );
}

export function craFileName(sheet: CraSheet, clientName: string | null): string {
  const clean = (v: string) =>
    v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
  return ["CRA", sheet.month, clean(sheet.userName), clientName && clean(clientName)].filter(Boolean).join("_") + ".pdf";
}
