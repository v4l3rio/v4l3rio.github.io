import { Fragment, type ReactNode } from "react";
import { Document, Page, Text, View, Link, Font, StyleSheet, Svg, Polygon, Rect, pdf } from "@react-pdf/renderer";
import type { ResumeData } from "./content";
import { jobTexts, mentions } from "./lib/tech-filter";

// Fonts in /fonts/cv are static TTFs with the "liga" feature removed, so "fi"/"fl"
// stay two real characters in the PDF text layer (ATS parsing, copy and search).
let registeredBase: string | undefined;
export function registerPdfFonts(base = "/fonts/cv") {
  if (registeredBase === base) return;
  registeredBase = base;
  Font.register({ family: "CV", fonts: [
    { src: `${base}/DMSans-regular.ttf`, fontWeight: 400 },
    { src: `${base}/DMSans-bold.ttf`, fontWeight: 700 },
  ] });
  Font.register({ family: "Display", src: `${base}/BricolageGrotesque-bold.ttf`, fontWeight: 700 });
  Font.registerHyphenationCallback(word => [word]);
}

// "Livrea" on the name band (slanted stripes, as on the side of a racing car; the colours belong to no team),
// highlighter marks on section titles and technologies.
const petrol = "#0c3245";
const orange = "#ff5a1f";
const sky = "#7cc9e0";
const mist = "#dcf0f7"; // sky, light enough to sit behind small text
const ink = "#14232c";
const soft = "#4c5f6a";
const rust = "#c23c08"; // orange, dark enough for small text
const blue = "#0c5a7d";

const pageWidth = 595.28;
const pageHeight = 841.89;
const side = 42;
const bandHeight = 100;

const s = StyleSheet.create({
  page: { paddingTop: 44, paddingBottom: 32, paddingHorizontal: side, fontFamily: "CV", fontSize: 10, lineHeight: "14.3pt", color: ink },
  band: { height: bandHeight, marginTop: -44, marginHorizontal: -side, marginBottom: 12 },
  bandArt: { position: "absolute", left: 0, top: 0 },
  bandText: { paddingLeft: side, paddingTop: 19 },
  name: { fontFamily: "Display", fontWeight: 700, fontSize: 40, lineHeight: "44pt", letterSpacing: -.8, color: "#ffffff" },
  role: { fontSize: 13, lineHeight: "18pt", fontWeight: 700, color: sky, marginTop: 2 },
  contact: { fontSize: 9.6, lineHeight: "16pt", color: soft },
  contactLink: { color: blue, textDecoration: "none" },
  slash: { color: orange },
  title: { flexDirection: "row", marginTop: 14, marginBottom: 9 },
  // The mark sticks out by its own padding, so the words stay on the text edge.
  titleMark: { fontFamily: "Display", fontWeight: 700, fontSize: 14, lineHeight: "18pt", color: petrol, backgroundColor: sky, marginLeft: -7, paddingHorizontal: 7, paddingTop: .6, paddingBottom: 1.4 },
  paragraph: { marginBottom: 5 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  heading: { fontSize: 11.8, fontWeight: 700, lineHeight: "16pt", flex: 1, paddingRight: 12 },
  category: { fontWeight: 400, color: soft },
  date: { fontSize: 9.8, lineHeight: "16pt", fontWeight: 700 },
  aside: { fontSize: 9.6, lineHeight: "16pt" },
  meta: { fontSize: 9.6, lineHeight: "14pt", color: soft },
  metaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 1.5, marginBottom: 5 },
  company: { fontWeight: 700, color: rust },
  // Takes all the free width: sized to its content, react-pdf wraps the last mark for no reason.
  tech: { flexDirection: "row", flexWrap: "wrap", gap: 4, flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  techRight: { justifyContent: "flex-end" },
  techMark: { fontSize: 8.9, lineHeight: "11pt", color: petrol, backgroundColor: mist, borderRadius: 2.5, paddingHorizontal: 5, paddingTop: 1.3, paddingBottom: 1.7 },
  entry: { marginBottom: 11 },
  bullet: { flexDirection: "row", marginBottom: 3 },
  marker: { width: 4.2, height: 4.2, backgroundColor: orange, marginTop: 5.4, marginRight: 8 },
  bulletText: { flex: 1 },
  skillRow: { flexDirection: "row", marginBottom: 4.4 },
  skillLabel: { width: 138, fontWeight: 700, paddingRight: 10 },
  skillValue: { flex: 1 },
  credentialTitle: { fontSize: 10.5, fontWeight: 700, lineHeight: "16pt", flex: 1, paddingRight: 3 },
  credential: { marginBottom: 9 },
  link: { color: blue, textDecoration: "underline" },
  note: { fontSize: 9.2, lineHeight: "13pt", color: soft, marginTop: -6 },
  archive: { flexDirection: "row", flexWrap: "wrap", fontSize: 9.6, lineHeight: "15pt", color: soft },
  archiveLabel: { fontWeight: 700, color: ink, marginRight: 6 },
  archiveItem: { marginRight: 4 },
  // Positioned from the top: react-pdf drops fixed elements that are positioned from the bottom.
  footer: { position: "absolute", left: side, top: pageHeight - 32, width: pageWidth - side * 2, fontSize: 8.6, lineHeight: "12pt", color: soft, textAlign: "right" },
});

const clean = (text: string) => text.replace(/[\u2011\u2013\u2014]/g, "-");
/** Keeps a number on the same line as the word it counts: "6 algorithms", "(3 pre-processing". */
const bindNumbers = (text: string) => text.replace(/(\d) (?=\p{L})/gu, "$1\u00a0");
const display = (url: string) => url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");

/** The painted band behind the name. */
function Band() {
  const h = bandHeight;
  const stripe = (left: number, width: number, fill: string) => <Polygon points={`${left},0 ${left + width},0 ${left + width - h * .55},${h} ${left - h * .55},${h}`} fill={fill} />;
  return <Svg style={s.bandArt} width={pageWidth} height={h} viewBox={`0 0 ${pageWidth} ${h}`}>
    <Rect x="0" y="0" width={pageWidth} height={h} fill={petrol} />
    {stripe(468, 30, sky)}
    {stripe(506, 160, orange)}
    {stripe(558, 12, petrol)}
  </Svg>;
}

/** Section title, marked with a highlighter. */
function Heading({ children }: { children: string }) {
  return <View style={s.title}><Text style={s.titleMark}>{children}</Text></View>;
}

/** A heading always travels with its first entry, so it can never be left alone at the foot of a page. */
function Section({ title, children }: { title: string; children: ReactNode[] }) {
  if (!children.length) return null;
  const [first, ...rest] = children;
  return <>
    <View wrap={false}><Heading>{title}</Heading>{first}</View>
    {rest}
  </>;
}

/** Contact details on one line, divided by orange slashes. */
function Slashed({ items }: { items: ReactNode[] }) {
  return <Text style={s.contact}>{items.map((item, index) => <Fragment key={index}>{index > 0 && <Text style={s.slash}>   /   </Text>}{item}</Fragment>)}</Text>;
}

function Tech({ items, right }: { items?: string[]; right?: boolean }) {
  if (!items?.length) return null;
  return <View style={right ? [s.tech, s.techRight] : s.tech}>{items.map(item => <Text key={item} style={s.techMark}>{item}</Text>)}</View>;
}

/** One list per entry: what was done, then how it was done. A single line stays a plain paragraph. */
function Points({ items }: { items: string[] }) {
  if (items.length === 1) return <Text>{items[0]}</Text>;
  return <>{items.map((item, index) => <View key={index} style={s.bullet} wrap={false}><View style={s.marker} /><Text style={s.bulletText}>{item}</Text></View>)}</>;
}

/** University and personal projects share one shape: name and links, then technologies, then what it is. */
function Project({ name, category, links, tech, team, children }: { name: string; category?: string; links: { label: string; url: string }[]; tech?: string; team?: string; children: ReactNode }) {
  return <View style={s.entry} wrap={false}>
    <View style={s.row}>
      <Text style={s.heading}>{name}{category && <Text style={s.category}>   {category}</Text>}</Text>
      <Text style={s.aside}>{links.map((link, index) => <Fragment key={link.url}>{index > 0 && "    "}<Link src={link.url} style={s.link}>{link.label}</Link></Fragment>)}</Text>
    </View>
    {(tech || team) && <View style={s.metaRow}><Tech items={tech?.split(" · ") ?? []} />{team && <Text style={s.meta}>{team.replace(" · ", ", ")}</Text>}</View>}
    {children}
  </View>;
}

/** Short working notes read as part of the description; long ones (the thesis) become a list under it. */
const inlineNotes = 200;

export function ResumePdf({ data }: { data: ResumeData }) {
  const { text: t, person, pdf: config } = data;
  return <Document title={`${person.name} - ${config.title}`} author={person.name} language={data.language}>
    <Page size="A4" style={s.page}>
      <Text style={s.footer} fixed render={({ pageNumber, totalPages }) => `${person.name}, ${pageNumber}/${totalPages}`} />
      <View style={s.band}>
        <Band />
        <View style={s.bandText}>
          <Text style={s.name}>{person.name}</Text>
          <Text style={s.role}>{person.role}</Text>
        </View>
      </View>
      <Slashed items={[t.location, t.availability, person.phone, <Link style={s.contactLink} src={`mailto:${person.email}`}>{person.email}</Link>]} />
      <Slashed items={[person.linkedinUrl, person.githubUrl, person.websiteUrl].map(url => <Link style={s.contactLink} src={url}>{display(url)}</Link>)} />

      <Section title={config.profileHeading}>
        {data.profile.map((paragraph, index) => <Text key={index} style={s.paragraph}>{paragraph}</Text>)}
      </Section>

      <Section title={config.experienceHeading}>
        {data.experience.map((job, index) => <View key={index} style={s.entry} wrap={false}>
          <View style={s.row}><Text style={s.heading}>{job.role}</Text><Text style={s.date}>{clean(job.date)}</Text></View>
          <View style={s.metaRow}>
            <Text style={s.meta}><Text style={s.company}>{job.company}</Text>{job.team && `, ${job.team[0].toLowerCase()}${job.team.slice(1)}`}</Text>
            {/* The paper version of the website's technology filter: which of its technologies this job uses. */}
            <Tech right items={data.filters?.filter(term => mentions(term, jobTexts(job)))} />
          </View>
          <Points items={[...job.details, ...(job.process ?? [])]} />
        </View>)}
      </Section>
      {data.experience.length > 0 && <Text style={s.note}>{t.workPrivacy}</Text>}

      <Section title={config.skillsHeading}>
        {data.skills.filter(skill => !skill.hideInPdf).map(skill => <View key={skill.id} style={s.skillRow} wrap={false}>
          <Text style={s.skillLabel}>{skill.label}</Text><Text style={s.skillValue}>{skill.value}</Text>
        </View>)}
      </Section>

      {/* The code of the personal projects is private, so the only link is the project page. */}
      <Section title={data.sideProjects.pdfHeading}>
        {data.sideProjects.items.map(item => <Project key={item.id} name={item.name} category={item.category} tech={item.tech} links={[{ label: display(item.pdfUrl), url: item.pdfUrl }]}>
          <Text>{bindNumbers(item.description ?? item.summary)}</Text>
        </Project>)}
      </Section>

      <Section title={config.projectsHeading}>
        {data.projects.filter(project => !project.hideInPdf).map((project, index) => {
          const notes = project.process ?? [];
          const inline = notes.join(" ").length <= inlineNotes;
          const links = [{ label: t.repository, url: project.repo }];
          if (project.proof) links.push({ label: project.proofType === "dataset" ? t.dataset : t.documentation, url: project.proof });
          return <Project key={index} name={project.name} category={project.category} tech={project.tech} team={project.team} links={links}>
            <Text style={inline ? {} : s.paragraph}>{bindNumbers([project.description, project.note, ...(inline ? notes : [])].filter(Boolean).join(" "))}</Text>
            {!inline && <Points items={notes} />}
          </Project>;
        })}
      </Section>
      {config.includeArchive && data.archive.length > 0 && <View style={s.archive} wrap={false}>
        <Text style={s.archiveLabel}>{t.archive}</Text>
        {data.archive.map((project, index) => <Text key={project.name} style={s.archiveItem}>{project.url ? <Link src={project.url} style={s.link}>{project.name}</Link> : project.name} ({project.year}){index < data.archive.length - 1 ? "," : ""}</Text>)}
      </View>}

      <View wrap={false}>
        <Heading>{t.education}</Heading>
        <View style={s.row}><Text style={s.heading}>{t.degree}</Text><Text style={s.date}>{clean(data.education.date)}</Text></View>
        <Text style={s.meta}>{t.university}<Text style={s.slash}>   /   </Text>{t.grade}</Text>
      </View>

      <Section title={config.credentialsHeading}>
        {data.credentials.map((credential, index) => {
          const pending = credential.inPreparation && credential.date !== t.preparation ? clean(credential.date) : null;
          return <View key={index} style={s.credential} wrap={false}>
            <View style={s.row}>
              <Text style={s.credentialTitle}>{credential.title}</Text>
              <Text style={s.aside}>{credential.inPreparation ? t.preparation : clean(credential.date)}</Text>
            </View>
            <Text style={s.meta}>{[credential.issuer, pending, credential.credentialId && `ID: ${credential.credentialId}`].filter(Boolean).join(", ")}{credential.url && <>    <Link src={credential.url} style={s.link}>{t.credential}</Link></>}</Text>
          </View>;
        })}
      </Section>

      {/* Availability is in the header contact line, so this block keeps only languages and, optionally, interests. */}
      <View wrap={false}><Heading>{t.languages}</Heading><Text>{t.languageDetail}</Text></View>
      {config.includeInterests && <View wrap={false}><Heading>{t.interests}</Heading><Text>{t.interestsDetail}</Text></View>}
    </Page>
  </Document>;
}

export async function createPdfBlob(data: ResumeData) {
  registerPdfFonts();
  return pdf(<ResumePdf data={data} />).toBlob();
}
