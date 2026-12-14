# #512 — samþykkt lagfæringarprompt v2 — 2026-12-14


**Jonesy APPROVED umferð 2 án nýrra skilyrða. Keyra aðeins þegar CURRENT er READY_FOR_CC og vísar hingað.** Aðeins C1–C4 úr result-review umferð 1. Ekki endursmíða samþykkt API/cache/katalog eða stækka umfang. Eigandaheimild allra tíu stendur; engin live veðurköll, key/.env-leit, Git/deployment/Drive/GitHub-skrif. Fyrri approved-prompt-v1.md óbreytt saga.

### C1 — allir punktar innan sýnilegs korts

Í FjallabakMapInner.jsx sleppa center/zoom þegar bounds er notað; fjarlægja óþarfan center-útreikning. Nota boundsOptions padding, t.d. [24,24], lazy mount-on-open óbreytt. Eftir opnun á síma/tölvu eiga allir tíu merkipunktar að vera **innan kortsrammans**, ekki bara til í DOM. Uppfæra fyrirliggjandi synthetic browser-script með dreifingu sem reynir á bounds (um 56×60 km kassi, engin raunhnit) og athugun á marker-bounding-box miðjum innan sýnilegs Leaflet ramma. Vafrasönnun hér er nauðsynleg vegna raunverulegs react-leaflet center/zoom forgangs; jsdom-mock sannar ekki fitBounds. Stubba API fyrir goto og loka flísum; ekki snerta eigandans dev-ferli. Nota fyrirliggjandi playwright, ekki nýtt framework.

### C2 — A/B swap aflýsir ekki yfirstandandi sókn sama pars

Pair-fetch effect í useFjallabakResearch skal ráðast af stöðugum kanónískum pairKey (og raunverulega nauðsynlegum stöðugum deps), ekki idA/idB sitt í hvoru lagi. Derive request IDs úr key ef þarf til réttra effect-deps; ekki þagga niður lint-rule með skipun. Swap sama pars má hvorki aborta né senda annað request. Velja nýtt par → swap meðan svar bíður → upprunalegt svar birtist undir réttum ID án loading-festu. Halda cancellation/obsolete-response vörn við raunverulega parbreytingu og StrictMode.

Bæta signal-heiðrandi deferred-fetch regression: deferred promise rejects AbortError við signal.abort; velja nýtt par, swap áður en resolve, staðfesta signal ekki aborted/0 aukaköll og loks rétta data+done. Einnig varðveita próf á svararöð og raunverulegu pair-abort.

### C3 — réttur IS/EN texti fyrir rannsóknarsafnið

Uppfæra fjallabakResearchPointPickerHint í báðum tungumálum til að lýsa rannsóknarpunktum almennt, ekki bara FB07/08 eða fullyrða svæðisaðild. Texti má virka líka fyrir tveggja-punkta DEV-undirsafnið, t.d. „FB-auðkenni vísa til rannsóknarpunkta, ekki staðfestra nafngreindra staða. Svæðisaðild getur verið óstaðfest.“ Sértækir server-katalog fyrirvarar við punktana halda sér. Prófa IS/EN og að úrelt tveggja-punkta fullyrðing hverfi.

### C4 — M1-próf sjálfstætt á hreinum checkout

Mocka loadManifest úr ./manifest.js með tilbúnum FB07/08-manifesti; enginn lestur/háð raunverulegu .local-artifacts. Spy/mock verification-budget svo sýnt sé 0 marker-skrif við höfnun. Prófa sérstaklega eitt af **nýju átta** ids (t.d. FB01), ekki aðeins FB99, bæði eitt sér og blandað við FB07: 400/unknown_id/0 fetch/0 marker í verify-ham. Ekki færa/eyða einkamanifesti til að prófa þetta, engin raunfs-skrif. Laga misleading athugasemdir í test um háð einkaskrá.

### Sannprófun/afhending

Keyra markviss Fjallabak-próf sem áður (upphafstalning CC169 í 13 skrám er ekki óháð staðfest af Ripley), ný regression-próf, lint/build. Endurnýta synthetic browser-check fyrir C1 á phone/desktop og C2 ef léttvægt; engin real provider/API-köll. Skrá nákvæmar niðurstöður í `cc-report-fixes.md`, ekki fullyrða að gamla 10/10 DOM-talning sanni sýnilegt kort. Raunveðurgæði nýju átta áfram NOT_TESTED.

CC setur CURRENT CC_IN_PROGRESS og CC_COMPLETE við afhendingu eins og venjulega; Jonesy skrifar `result-review-fixes.md`. Heimilar breytingar: kort/hook/IS-EN þýðing og tengd tests/browser-script/docs, ekkert nýtt architecture/cache/aðliggjandi UX. N1 kanónísk result-röð er valkvætt og ekki blocker; N2 fyrri-punktagögn ekki tekið inn sem nýtt verkefni. Stöðva þegar C1–C4 virka og checks standast. Þetta er önnur review-umferð fyrir sömu afhendingu; ekki hefja sjálfvirka þriðju umferð.

## Keyrslusamhengi

Lesa AGENTS/CLAUDE, docs/ai/README/CURRENT, fyrra approved-prompt-v1.md sem umfangssögu, cc-report.md og result-review.md C1–C4 áður en hafist er handa. Ekki keyra fyrra v1 aftur; aðeins leiðréttingar hér. Jonesy review v2 í prompt-review.md er samþykkið. Ekki bæta valkvæðu positive-marker-prófi við nema það hjálpi nauðsynlegri C4-sönnun; ekkert raunfs-marker skrif.
