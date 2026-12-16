import { ArrowUpRight, Download, ExternalLink, File, Globe, Info } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  DECLARATION_LANGUAGES,
  documentDownloadUrl,
  documentReader,
  fileExtension,
  type DeclarationFile,
  type DeclarationFormats,
} from "@/lib/types/event-declaration"
import type { EventPageConfig } from "@/lib/types/event-page-config"
import { cn } from "@/lib/utils"
import { AccessibilityEmblem, DocumentIcon, Lotus, OpenBook } from "./declaration-art"
import styles from "./declaration-formats-panel.module.css"

function formatCard(file: DeclarationFile | null, ne: boolean) {
  if (!file) {
    return {
      kind: "online",
      label: ne ? "अनलाइन कागजात" : "Online Document",
      detail: ne ? "ब्राउजरमा कागजात खोल्नुहोस्।" : "Open the shared document in your browser.",
      icon: <Globe className="size-full" />,
    }
  }
  const ext = fileExtension(file.filename)
  switch (ext) {
    case "html":
    case "htm":
      return {
        kind: "html",
        label: ne ? "HTML संस्करण" : "HTML Version",
        detail: ne ? "ब्राउजरमा घोषणापत्र पढ्नुहोस्।" : "Read the declaration online in a web-friendly format.",
        icon: <Globe className="size-full" />,
      }
    case "pdf":
      return {
        kind: "pdf",
        label: ne ? "PDF संस्करण" : "PDF Version",
        detail: ne ? "नेपाली PDF डाउनलोड गर्नुहोस्।" : "Download the PDF document in English.",
        icon: <DocumentIcon word={false} />,
      }
    case "epub":
      return {
        kind: "epub",
        label: ne ? "EPUB संस्करण" : "EPUB Version",
        detail: ne ? "ई–रिडरका लागि।" : "For digital reading devices.",
        icon: <OpenBook />,
      }
    case "doc":
    case "docx":
      return {
        kind: "docx",
        label: ne ? "वर्ड कागजात" : "Word Document",
        detail: ne ? "सम्पादन गर्न मिल्ने कागजात।" : `Editable ${ext.toUpperCase()} format.`,
        icon: <DocumentIcon word />,
      }
    default:
      return {
        kind: "other",
        label: [ext.toUpperCase(), ne ? "फाइल" : "File"].join(" ").trim(),
        detail: file.filename,
        icon: <File className="size-full" />,
      }
  }
}

interface Props {
  eventTitle: string
  declaration: EventPageConfig["declaration"]
  summit: boolean
}

export function DeclarationFormatsPanel({ eventTitle, declaration, summit }: Props) {
  const languages = DECLARATION_LANGUAGES
    .map(({ key, lang, label }) => ({ lang, label, formats: declaration[key] }))
    .filter(({ formats }) => formats.online_url || formats.files.length)
  const [first] = languages
  if (!first) return null

  const badge = (
    <p lang="en" className={cn(styles.badge, "inline-block rounded-full border px-3 py-1 text-xs font-bold tracking-wider uppercase")}>
      {eventTitle}
    </p>
  )

  return (
    <div className={cn(styles.panel, "relative isolate overflow-hidden rounded-[1.25rem] border p-4 [overflow-wrap:anywhere] sm:px-6 sm:py-5")}>
      <div aria-hidden="true" className={cn(styles.emblem, "absolute top-3 right-0 -z-10 hidden w-44 lg:block")}>
        <AccessibilityEmblem />
      </div>
      {languages.length === 1 ? (
        <>
          <div className="lg:max-w-[83%]">{badge}</div>
          <LanguageFormats {...first} summit={summit} />
        </>
      ) : (
        <Tabs defaultValue={first.lang} className="gap-2">
          <div className="flex flex-wrap items-center justify-between gap-3 lg:max-w-[83%]">
            {badge}
            <TabsList
              aria-label="Declaration language"
              className={cn(styles.languages, "grid h-auto max-w-full grid-cols-2 rounded-full border p-0.5")}
            >
              {languages.map(({ lang, label }) => (
                <TabsTrigger
                  key={lang}
                  value={lang}
                  lang={lang}
                  className={cn(
                    styles.language,
                    "relative h-auto min-h-9 min-w-0 rounded-full px-3 py-1 text-sm font-bold whitespace-normal",
                    "before:absolute before:-inset-y-1.5 before:inset-x-0"
                  )}
                >
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {languages.map((language) => (
            <TabsContent key={language.lang} value={language.lang} lang={language.lang} className={styles.content}>
              <LanguageFormats {...language} summit={summit} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  )
}

interface LanguageProps {
  formats: DeclarationFormats
  lang: "en" | "ne"
  label: string
  summit: boolean
}

function LanguageFormats({ formats, lang, label, summit }: LanguageProps) {
  const { files, online_url: docsUrl } = formats
  const ne = lang === "ne"
  const available = (docsUrl ? [...files, null] : files).map((file) => ({
    file,
    reader: file ? documentReader(file) : null,
    ...formatCard(file, ne),
  }))
  const order = ["html", "online", "pdf", "epub", "docx", "other"]
  available.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
  const reader = available.find((item) => item.reader)?.reader
  const online = docsUrl || reader?.href
  const onlineType = docsUrl ? "" : reader?.html ? "HTML" : "PDF"
  const count = available.length
  const read = ne ? "अनलाइन पढ्नुहोस्" : "Read Online"
  const newTab = ne ? "(नयाँ ट्याबमा खुल्छ)" : "(opens in a new tab)"
  const download = ne ? "डाउनलोड गर्नुहोस्" : "Download"
  const intro = ne
    ? count === 1
      ? "घोषणापत्रको नेपाली संस्करण यहाँ उपलब्ध छ।"
      : "सबैको पहुँच सुनिश्चित गर्न विभिन्न पठन शैली र सहायक प्रविधिका लागि घोषणापत्रको नेपाली संस्करण विभिन्न डिजिटल ढाँचामा उपलब्ध गराइएको छ।"
    : summit
      ? "To ensure wider access, we have prepared an English translation of the Pokhara Declaration in multiple digital formats, designed to support different reading preferences and assistive technologies."
      : "Choose the English version that works best with your device or assistive technology."

  return (
    <section lang={lang} aria-labelledby={`declaration-${lang}`}>
      <div className="lg:max-w-[83%]">
        <h3 id={`declaration-${lang}`} className="mt-1.5 text-[1.375rem] leading-tight font-extrabold tracking-tight sm:text-3xl lg:text-[2rem]">
          <span className="sr-only">{label} — </span>
          {ne ? "पहुँचयोग्य ढाँचामा घोषणापत्र" : "The Declaration, in accessible formats."}
        </h3>
        <p className="mt-2 max-w-[92ch] text-base leading-relaxed text-pretty">{formats.introduction || intro}</p>
      </div>

      {online && (
        <div className={cn(styles.recommended, "mt-5 flex flex-wrap items-center gap-3 rounded-2xl border p-4 sm:gap-6 sm:px-5 lg:pl-6")}>
          <div aria-hidden="true" className="hidden h-[4.5rem] w-[6.25rem] border-r-2 pr-6 lg:block">
            <OpenBook rays />
          </div>
          <div className="min-w-0 flex-[1_1_19rem]">
            <p className={cn(styles.accent, "text-xs font-bold tracking-[0.15em] uppercase")}>
              {ne ? "सिफारिस गरिएको विकल्प" : "Recommended experience"}
            </p>
            <h4 className="my-0.5 text-xl leading-tight font-extrabold tracking-tight sm:text-2xl">
              {ne ? "घोषणापत्र पढ्नुहोस्" : "Read the Declaration"}
            </h4>
            <p className="text-[0.9375rem] leading-snug">
              {docsUrl
                ? ne ? "ब्राउजरमा घोषणापत्र खोल्नुहोस्।" : "Open the declaration in your browser."
                : ne ? `ब्राउजरमा ${onlineType} संस्करण खोल्नुहोस्।`
                : onlineType === "PDF" ? "Open the English PDF in your browser."
                : "Open the accessible HTML version online."}
            </p>
          </div>
          <a
            href={online}
            hrefLang={lang}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(styles.primary, "inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-full px-5 py-2 text-center text-[0.9375rem] font-bold max-sm:w-full")}
          >
            <span>{read}<span className="sr-only"> {label} {onlineType} {newTab}</span></span>
            <ArrowUpRight className="size-5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      )}

      {files.length > 0 && (
        <>
          <div className="mt-5 mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xl leading-tight font-extrabold tracking-tight sm:text-2xl">
              {ne ? "आफ्नो ढाँचा छान्नुहोस्" : "Choose Your Format"}
            </h4>
            <span className={cn(styles.badge, "rounded-full px-2.5 py-1.5 text-xs font-bold tracking-wider uppercase")}>
              {ne ? `${count.toLocaleString("ne-NP")} ढाँचा` : `${String(count).padStart(2, "0")} ${count === 1 ? "format" : "formats"}`}
            </span>
          </div>
          <ul className="grid gap-3 lg:grid-cols-2">
            {available.map(({ file, kind, reader, label: title, detail, icon }) => {
              const showName = file && (kind === "other" || available.filter((item) => item.kind === kind).length > 1)
              const readUrl = file ? (reader?.html ? reader.href : "") : docsUrl
              const downloadUrl = file ? documentDownloadUrl(file.url, file.filename) : undefined
              const ActionIcon = readUrl ? ExternalLink : Download
              return (
                <li
                  key={file?.url ?? "online"}
                  data-format={kind}
                  className={cn(styles.card, "flex min-w-0 items-center rounded-2xl border lg:odd:last:col-span-2")}
                >
                  <a
                    href={readUrl || downloadUrl}
                    hrefLang={lang}
                    download={readUrl ? undefined : file?.filename}
                    target={readUrl ? "_blank" : undefined}
                    rel={readUrl ? "noopener noreferrer" : undefined}
                    className={cn(styles.cardLink, "flex min-w-0 flex-1 flex-wrap items-center gap-3 self-stretch rounded-2xl p-3 sm:pl-4 xl:gap-4")}
                  >
                    <span aria-hidden="true" className={cn(styles.icon, "grid size-12 shrink-0 place-items-center rounded-full p-2.5 sm:size-14 sm:p-3")}>
                      {icon}
                    </span>
                    <span className="min-w-0 flex-[1_1_6rem] sm:basis-32">
                      <strong className="block text-base leading-tight sm:text-lg">
                        <span className="sr-only">{label} </span>{title}
                      </strong>
                      <span className="mt-0.5 block text-sm leading-snug">{showName ? file.filename : detail}</span>
                      {file && !showName && <span className="sr-only"> {file.filename}</span>}
                    </span>
                    <span className={cn(styles.action, "inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-full px-3.5 py-2 text-sm font-bold max-sm:w-full")}>
                      <ActionIcon className="size-4 shrink-0" aria-hidden="true" />
                      <span>{readUrl ? read : download}</span>
                      {readUrl && <span className="sr-only"> {newTab}</span>}
                    </span>
                  </a>
                  {file && readUrl && (
                    <a
                      href={downloadUrl}
                      download={file.filename}
                      hrefLang={lang}
                      aria-label={`${download} ${label} HTML — ${file.filename}`}
                      title={`${download} HTML`}
                      className={cn(styles.save, "mr-3 grid size-11 shrink-0 place-items-center rounded-full max-sm:mb-3 max-sm:self-end")}
                    >
                      <Download className="size-5" aria-hidden="true" />
                    </a>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}

      <div className={cn(styles.note, "relative isolate mt-3 flex items-start gap-3 overflow-hidden rounded-2xl p-3 sm:px-5 lg:pr-36")}>
        <Info aria-hidden="true" className="mt-0.5 size-7 shrink-0" />
        <div>
          <h4 className={cn(styles.accent, "text-base font-bold")}>{ne ? "पहुँचयोग्यताको महत्त्व" : "Accessibility Matters"}</h4>
          <p className="text-sm leading-snug">
            {ne
              ? "यी ढाँचाहरूले अपाङ्गता भएका व्यक्तिहरूलाई आफूले रोजेको प्रविधि प्रयोग गरी घोषणापत्र पढ्न मद्दत गर्छन्।"
              : "These alternative formats are intended to support persons with disabilities and ensure the declaration is accessible to everyone, regardless of their preferred technology."}
          </p>
        </div>
        <div aria-hidden="true" className={cn(styles.lotus, "absolute right-0 bottom-0 -z-10 hidden w-32 lg:block")}>
          <Lotus />
        </div>
      </div>
    </section>
  )
}
