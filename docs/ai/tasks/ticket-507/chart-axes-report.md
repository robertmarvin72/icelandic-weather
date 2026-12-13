# #507 — hita- og tímaásar, 2026-12-13

Eigandi bað um beina UX-lagfæringu eftir skjáskot sem sýndi raunveður. Hitaferlar hafa nú tölumerktan sameiginlegan °C-kvarða, grindarlínur og dagsetningar/klukkustundir á sama tímaás. Kvarði reiknaður úr hitagögnum beggja punkta í sama 96h-glugga og varðveitist við A/B-skipti. Hver ferill notar sameiginlegu tímamerkin og gap þegar gildi vantar; engin gagnagöt tengd með tilbúinni línu. IS/EN-heiti tímaáss og SVG-lesheiti til staðar, engin dependency eða backend-breyting.

Breytt: src/pages/FjallabakResearch.jsx, src/i18n/translations.fjallabakResearch.js, src/pages/FjallabakResearch.test.jsx. Ný regression-prófun með tveimur mismunandi hitastigum staðfestir sömu min/max/tímaása, mismunandi ferilslóðir, A/B-skipti og IS/EN-ásheiti.

Sannprófun Ripley: 43 markviss próf PASS (síða/presentation/UTC), lint PASS, production-build PASS með fyrirliggjandi bundle-size warning. Engin ný live-veðurbeiðni eða secret-aðgerð frá agent, enginn stage/commit/push/deploy. Raunvafraútlit ekki skoðað aftur af Ripley í þessari lotu; notandi getur skoðað núverandi dev-síðu eftir HMR. Frumgerðin áfram dev-only.
