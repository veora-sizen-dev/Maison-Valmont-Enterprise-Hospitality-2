> **Status:** Template — requires owner completion and legal review.

# Intellectual Property Inventory

**Product:** `Maison Valmont — Enterprise Hospitality Platform` (`v2.0.0` · `Production Edition`)  
**Owner:** `[OWNER_LEGAL_NAME]`  
**Distributable Files Inventoried:** `207`  
**Generated (UTC):** `2026-12-02T10:12:11.283Z`

## 1. Directory & Asset Summary
| Layer / Directory | File Count | Classification |
| --- | ---: | --- |
| `.github` | 1 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `(root)` | 35 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `app` | 39 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `commercial` | 11 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `contracts` | 4 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `docs` | 1 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `features` | 15 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `hooks` | 1 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `ip-evidence` | 5 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `legal` | 13 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `lib` | 1 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `public` | 16 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `scripts` | 6 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `security` | 7 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `shared` | 33 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `src` | 10 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `tests` | 5 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |
| `widgets` | 4 | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |

## 2. Excluded Private & Secret Paths (Never Distributed)
- `.env*` (except `.env.example`), `.secrets/`, `private/`, `*.pem`, `*.key`, `*.p12`, `*service-account*`
- `commercial/records/*` (except `.gitkeep`), `commercial/certificates/*`, `*.private.json`
- `.ip-backup/`, `.next/`, `node_modules/`, `.git/`, `evidence/*.sig`

## 3. Complete File Register
| Path | Size (Bytes) | SHA-256 |
| --- | ---: | --- |
| `.env.example` | 1241 | `e2b0ce57387a1a14b12e62f7f68b1036e984a990bb2009ca339bb309409dc9e0` |
| `.eslintrc.json` | 24 | `a66f8ca4ad166f1999822967959ede701f895533cee9bff92b4edc92a47e8a25` |
| `.github/workflows/ci.yml` | 1470 | `3ed71d17a0dec5b6f2b6ee065f61ee39b6661f67a1ae65f7faeaf459eca5477e` |
| `.gitignore` | 314 | `76c7411b9c1431d661f1c00a8f4d9bdc9c5d11e34e5a0cd845f4f28cb9b35cf5` |
| `ABUSE_REPORTING.md` | 2609 | `65cc7acf6002b2d5a56257b9116bb2fb49bd2f034724552d36168d3b49fb629d` |
| `app/about/page.tsx` | 588 | `4117a0465454bc6828fc2596b42ae35664a0e0ae1b2f076012c9b2555f768f12` |
| `app/account/page.tsx` | 570 | `a24d9531839494d76db57b7d38b0a6c4b153c6e99abf1c6ab76e9119783eeddf` |
| `app/admin/page.tsx` | 578 | `9056b058f588c7dfae2fc564d5aa49ac99dee01907732ac9fda32455a624f0e7` |
| `app/api/admin/bootstrap/route.ts` | 4807 | `774e38e42fd5ac46d830695a4ebf50e87dd5f47d5045e72b853a8bfe664b07a3` |
| `app/api/auth/verify/route.ts` | 1031 | `493dbe98961d404291df05cf62cf4e569602424677a1df7c80c99ca58257a537` |
| `app/api/bookings/[id]/route.ts` | 3410 | `b5016aa08c12f5f629edf0dde8108ad3855f14ca53d4ad353c544475162e6bbb` |
| `app/api/bookings/route.ts` | 8102 | `58348a0ab82786b2a9cfe952446c8a858e0751b282827da4096f834cdec46a42` |
| `app/api/gdpr/route.ts` | 3299 | `29ff1a31a28517a898d475b76556a85efbbc0972bc01782509e87cbdb95c3bef` |
| `app/api/health/route.ts` | 1285 | `d10b9d459e3d74dcb180310283811bdb071e1e8cbb77a4a3deca153d1bea8d55` |
| `app/api/inquiries/route.ts` | 10487 | `54a2490ee78a804fdbe974d9fe8f69ff17d2b549a6150c6e709b2df7e4442a3a` |
| `app/api/menu/route.ts` | 2789 | `a4114cdfbbb0af3da653cc0f65b49168020a2da563a0c06b2e891e4cc8bd62d1` |
| `app/api/offers/route.ts` | 2456 | `e7a49608d0d11b322e6683292eee1af70705003bc3e2db15865d2bbfe069d940` |
| `app/api/orders/[id]/route.ts` | 2491 | `558b33c3ce04709a07ac3976cd44657151e308fc830ae8b5aea1aa49f7b813f8` |
| `app/api/orders/route.ts` | 8224 | `5063a611a7e816c76f3d57303ac83150c814769e609c68dd977d21128cdb12cb` |
| `app/api/payments/intent/route.ts` | 8689 | `374eec3b2abdb208619e4916f14575e76945505cdfd04c5fa75328b795084847` |
| `app/api/payments/refund/route.ts` | 3450 | `378fd0bc24f196886c3da7b8dff231ba94f6c8b8aab45d828c6ced0817bf475d` |
| `app/api/payments/webhook/route.ts` | 1930 | `f2f65b6c9091d8d844295eb681107331d8e03aa1cd9ab4b33040b2bb154371d5` |
| `app/api/ready/route.ts` | 1382 | `8e2c3c6152322e41cdbef44f29312ebc29ff843390ad56561ed4613802fde039` |
| `app/api/reservations/[id]/route.ts` | 2613 | `ede496bc72be35531f3d8e18f1a5c856841085e0824999e45cbb9912e3cde10e` |
| `app/api/reservations/ics/route.ts` | 2988 | `91d1648e6c74a7938d6ef37326601b7b10b4816cabcc2f7b22e305708f279f82` |
| `app/api/reservations/route.ts` | 4567 | `344dff5324d6db25bf69f68f47c329d75415c1e5a816a9a93ef5a07945754b07` |
| `app/api/rooms/route.ts` | 2581 | `b019fca8ed0f26a064ec36e2cc05dc735f3e3b617572ae53aaa29f957c10c814` |
| `app/api/telemetry/route.ts` | 1154 | `3564919dfc44e8a73c8f956cc008855a134dc74d7e0eeb0143396420af249a1a` |
| `app/error.tsx` | 972 | `93d0670cb1fb5c31e93e1dbdb733c2f52ef4294c5646fd7b567794aee6885dca` |
| `app/events/page.tsx` | 609 | `e1c1f94cf69a6f3749cac4ada929fa9f7d2426b872e6ce473cb15adc7047ee2f` |
| `app/globals.css` | 1593 | `dbae43be5250316f614e7c874c1ad8964d7bd2861b164febc38995b4389e7146` |
| `app/layout.tsx` | 2848 | `b9f49788e16b299f6d0498bcb6b06d9c9f7deb32e274164155cbb2058ba8c558` |
| `app/legal/page.tsx` | 673 | `7e74f976423c4f6fe430f532a82be441acfd2d700fe6f80e9ec82d9d58d755eb` |
| `app/location/page.tsx` | 624 | `51148b8e9a95ee16216c9d818df23189a8c60b8670de3ebbafd9a968d109ed32` |
| `app/manifest.ts` | 1036 | `95c3d5293c66d49001d9e4bddb0f449a23fbf4ae8652b6829c525b3e964b0bee` |
| `app/menu/page.tsx` | 782 | `609522a395bcbd08d828b75136a2cb3cf09e81c41047d585c5c280e97d63fc78` |
| `app/not-found.tsx` | 1219 | `e80dc22a0ccd30a27a5c48ef613a62b8ff2140a40e807265c627cd4da6e53a5e` |
| `app/offers/page.tsx` | 596 | `c237e5bd55ebef56d4b333fc408d68676608f9bf4dedf90f174f905f1b00ee4f` |
| `app/page.tsx` | 303 | `973da83840f67c2844cc5f9c16341889a054c0ac5e9c6f4a6b4fa4a490628d19` |
| `app/providers.tsx` | 1224 | `5a785f13469b77f757e1aad908ad96635d2fbe0047b2b827e9e7d7d01971916b` |
| `app/reservations/page.tsx` | 831 | `2f519d35dc2069a76fd7027510ea1aeb11aae5e37f54b4a4c1828d3ee033e9c7` |
| `app/rooms/page.tsx` | 782 | `d1150e7055ebffd3424be67580db3875b678592fa4885e126eea2b71953aa915` |
| `app/services/page.tsx` | 605 | `9fa95da3f400ddaebfe5921667dae305d16fa495f2451b5cc9c95acb7d1d91da` |
| `app/sitemap.ts` | 735 | `5c2c8725af41ac31c83f4f26b96b2c2ca797f33da5166585abccea486bde487a` |
| `ARCHITECTURE.md` | 2325 | `f44b0fe7093d8da1b9d4558593d09f540938d3060aad8a9d04bac95eeeb1502c` |
| `commercial/certificates/.gitkeep` | 109 | `4f6d97e9be17ef84032b751d258b9b5dbf093a89bc17e523c9297446da899117` |
| `commercial/LICENSE_CERTIFICATE_TEMPLATE.md` | 2411 | `ceab6a096a73c73db23a54bc4f60ecd0e942869a9ebf43fa779c6eab89825e97` |
| `commercial/LICENSE_ID_SCHEME.md` | 2758 | `9505ed38417f3d775627be72b870f87b78a7e74bc64f7945bb2e5bf3c7a8987c` |
| `commercial/license-certificate.template.json` | 1288 | `7acb2f476c64d05fdf82f6808d9ac3d826ebce4f4012ebe4765a04a3e17b6246` |
| `commercial/license-verifier.mjs` | 6429 | `386831b19629f3947f18b0283a2ef86548de004ecb3089bc9b2f74c6dc2610e6` |
| `commercial/product.json` | 2188 | `1f66328123a49e9d98026a863b9ada875c11fa6125c4cd9f1cc5d5f261252447` |
| `commercial/records/.gitkeep` | 108 | `a1c381a5b8dd6def5bb7223e35eb6f02e2e62a5b311ffb6ae473173684742e6c` |
| `commercial/schemas/customer-record.schema.json` | 1955 | `ef5c9a3d4944667a7211c1cb2fa74f31fc553a7204240dbceba955d3264885d4` |
| `commercial/schemas/purchase-record.schema.json` | 2390 | `241feca96892878ae23f0df02ea2122614a61fe59cd5c483f071dbb00342d613` |
| `commercial/SUPPORT_POLICY.md` | 2075 | `c3e2eeada7a278fe246b0208052106ecce000d060741063c3bea1f2bb26267b6` |
| `commercial/UPDATE_POLICY.md` | 1929 | `513dc51536f76c883d1230238a074d40ee40a87789f0d0219213494698c2644e` |
| `contracts/database-blueprint.sql` | 7606 | `1a822ff9d1dd73680df291751ad15bbe92869bbae98f991a2ad6bf01ea6a7004` |
| `contracts/erd.md` | 1313 | `bb1e960b1065307e07bb2014cc87ef884dd1fe8a00fb59ed5801afdf683d299a` |
| `contracts/graphql-schema.graphql` | 1853 | `65977515708291b0161b5975b2852b0880cd0db261df73ca6be890ee64c1e0c6` |
| `contracts/openapi.yaml` | 6604 | `4efd45d1ff5cd8fe41fdc89dd267a14bad7d642480d34728df623776ee1ecd41` |
| `COPYRIGHT_NOTICE.md` | 1367 | `c14b1ad2739a065ed178de5217ef347b2e2643b32cfd3762b2c6125501c2d3c6` |
| `DMCA_TAKEDOWN_TEMPLATE.md` | 2888 | `c87a359b0118a67852f4062beca96622533817725a53142adaf4dc7951ab12fb` |
| `Dockerfile` | 337 | `ec4fe712bc816a16160b8cb598e45f70e87a00f53589acf3efeff7e90b0d97c0` |
| `docs/RUNBOOKS.md` | 1743 | `1e1774f3413c09b58264e0c8588e89d5e2742cdd73f21e544d18e3fa249d2876` |
| `eslint.config.mjs` | 522 | `1b56f3f1316121a2c63666c67ce8782650972c4b2df645914de98b03a48dcac9` |
| `EVIDENCE_LOG.md` | 23552 | `cde118878f0c780bb3874ac775506f19f46b4ef1a6ef80b21d3fa3cbaa574a8c` |
| `evidence-manifest.json` | 33935 | `5cd154f0a1d535e951935e91221d457e0034011d5e7cffb17c73cee0990d7a73` |
| `features/account/AccountPortal.tsx` | 29791 | `a83b54d8cd9fd883ceb96f3f1721bd23093c1c3ae7c51bddcf715e320072d2fa` |
| `features/admin/ConsoleOverviewAndAnalytics.tsx` | 11932 | `cd3f3437c75850b98e18b0e701625f6bd406984e9b1d43642ac53b01aba1eed9` |
| `features/admin/GrowthAndPlatformPanel.tsx` | 27294 | `cbe9b851d31eaad692b37a50c740efede75bcea9645091e0255089f1bb520298` |
| `features/admin/HotelOperationsPanel.tsx` | 20954 | `26d4bf977f3ea4f19a6294cd34962c31d1c3fdcddcd3475741b6d267e04156d7` |
| `features/admin/RestaurantOperationsPanel.tsx` | 27331 | `b8a38f8041e7717ece21e21e454cdb3fbc88f7189ca50bc98942f9e3b2c15571` |
| `features/content/AboutTrustExperience.tsx` | 28491 | `dea5b9300eeb16cf9b301b3e67ab47962ac1083912e9cd13bcc198b80d054d0f` |
| `features/dining/DiningMenuExperience.tsx` | 29952 | `2060f2543fabe485310b61a62aa118bdce31669209c079a7dec431ba8f79155c` |
| `features/legal/LegalLicensingExperience.tsx` | 12669 | `c5116f09d3d22ffefda47049e7402729cd856401907aa377e049fda597c4408e` |
| `features/location/EventsLocationExperience.tsx` | 22585 | `77a9fac427bfa8806817ddfbbd2948aef9c9bc85033ef7c9fb50498140ccfc09` |
| `features/location/LiveChatWidget.tsx` | 8325 | `c866cf07129196986c9105bf5c49ac43996279b83ce0d505c001a26fa90c7397` |
| `features/offers/OffersLoyaltyExperience.tsx` | 23381 | `2f5dcd27faee85a9441d681819c9fdb5ea85fe8e2fc2f58de326b7c3fadc2113` |
| `features/ordering/CartCheckoutDrawer.tsx` | 33425 | `66852cbe77a49017391355b4cbc3a596c6ddc2c7996ad145aa580a559fba678e` |
| `features/reservations/TableReservationExperience.tsx` | 24072 | `62f2f099fed007799991873da8330e26fd16da873ace3df95b430909e988bf6b` |
| `features/rooms/RoomsBookingExperience.tsx` | 38488 | `3e0e530fc2df09d5a67a9e6731a52fba0111538d2ba42e9135e6bbe7e371cf4b` |
| `features/services/HotelServicesExperience.tsx` | 19507 | `4982d2636d713a94a2fa2d3779a6658533df3be0c2acf2170ce79700e6a82696` |
| `firebase-applet-config.json` | 564 | `c52bc412378dbdbaea7f0e10bca31d785845eef1873f50d406502ccc8c504873` |
| `firebase-blueprint.json` | 40996 | `2eb867785edebdc4a2665073d321f1edcfa8ac2e7aeb2476d76afef5622e5cc5` |
| `firebase.json` | 97 | `e817f89d2f9776ba460ec062be7d40f827b8f910d740cff2522b72232f1cdf5a` |
| `firestore.indexes.json` | 1895 | `d72e0467313badb149d685b91f78b244c810ddd7aef31094dd1a820ab5c4ef54` |
| `firestore.rules` | 57775 | `933a48f485349596baaf31ad711a74a95e305d588c1fa7db781d285f8a053211` |
| `hooks/use-mobile.ts` | 752 | `1b28827f07f3618da0175ea425599250746110ec2d62c5b8cf9d101e1873455d` |
| `INTEGRATION.md` | 1789 | `3cb2c81a84f88478f7663d76c686c5df5765127ca1f9dc770c728986f71ac80b` |
| `IP_AUDIT_AND_INVENTORY.md` | 5688 | `384b8febaa56c150b7447393ec4730637af7bae542382830288950307b43f53a` |
| `ip-evidence/AI_PROVENANCE.md` | 1765 | `8a372f04f4e8f6c842ef3de77cd2e286e484c50695efe0c3dc1881d8b4968517` |
| `ip-evidence/ASSET_PROVENANCE.md` | 6779 | `355c21a76fccfc0bcce561b870fc947db142868aa64da89c3fd6b2a4a288467b` |
| `ip-evidence/CREATION_RECORD.md` | 1101 | `197926216f538a60c614a517f0906d481c8867fe15669093e6ff1ad9a8895be3` |
| `ip-evidence/GIT_HISTORY.log` | 332 | `60ebd891ab3abb2a2d29cc3aa098a6ef6dd565c31b5da47d80e1fd0d198b46f6` |
| `ip-evidence/IP_INVENTORY.md` | 24289 | `faf32a42e3eb6e045e66ea9d5939548b8a5ef366b371a740e39a10a11199aa22` |
| `legal/COMMERCIAL_LICENSE.md` | 5379 | `ae1e32b08d505b8faf0823e5490a14d09dfcf3f4ac15117fd196227f9cc672ae` |
| `legal/CONTENT_MODERATION_POLICY.md` | 3717 | `ecbe7c1dd47e009c09d392de940993be304bf46d8021f581ccdf7db9aab62361` |
| `legal/COPYRIGHT_NOTICE.md` | 2007 | `a969b4700cd9c087c5408f0db817fa6aa4eaeae49ea05ff5b8a9b61fa55080d3` |
| `legal/EULA.md` | 5028 | `1e478cc4ac169745f3f76abe9ba435a5c366161f60253d15a3deaa838ecf7c29` |
| `legal/PERMISSIBLE_USE_CHANGELOG.md` | 2148 | `3cd2f493f484d51a044273cec21a34a32db9a2158b5bb626fee4620ea847e9ca` |
| `legal/PERMISSIBLE_USE_POLICY.md` | 7583 | `714dded34d608b311682eb43310bce27e24abfdc0191dbabaf4c23667fa0835f` |
| `legal/permissible-use-allowlist.json` | 9227 | `a0c27a1f0e17168fe828491d5804765bd71c6994a3e717f8654accf3d8f11976` |
| `legal/permissible-use.json` | 3966 | `41187c3c3d4c0094927b889f3191359646b317e5cda2c91e93fd218cfca8269c` |
| `legal/REFUND_POLICY.md` | 1994 | `07a03f76c87b4ed18bd4b42438715f6a46b706472aadab73c5b682de76bc85e3` |
| `legal/TERMS_OF_SALE.md` | 3414 | `dbbba9e6d246a5abfa434f280bb56f19d928de6da415af961b62faea5e8646bb` |
| `legal/THIRD_PARTY_CATEGORY_CONTROLS.md` | 2851 | `64f5da770b1ab4c5062f20eaa90bf3a30340d3a1b8f241e0f1cdf345b8fea13f` |
| `legal/THIRD_PARTY_NOTICES.md` | 5081 | `00fba4de8e3da863b0b2a44131652d7145964a6453f764e9a759dee28c272c86` |
| `legal/TRADEMARK_NOTICE.md` | 1799 | `c98923e04799d86d4997f8d242fa24a6f39146d0c8d7e7c6ec8741fea1dad693` |
| `lib/utils.ts` | 317 | `9ed0c3ab7aadf25aee273f150b2027c4fed813c8f737b875f2c2a4c735750d59` |
| `LICENSE` | 4119 | `8f084136be1bb9290aaf44ba3d036f0af92ea439ab5f5c3865a38e0acd1ea904` |
| `metadata.json` | 497 | `adbb16659822356ddb565c31801d0f3a60fd2f71c7c68bbd00c85969c47fae62` |
| `netlify.toml` | 231 | `bb2d6de2f271328274c263a709d6597831719ce1bff6792f371a222542dd14fb` |
| `next.config.ts` | 2460 | `6c5bea944828eda7e8b9a0b803abd8d8bbae4286a6b3d70c065b9eed62dc4adc` |
| `NOTICE` | 4342 | `b83ed1d5ae027b7108eeac8907fb83835b1e65f7842ed3a6e0d22bdfa47d2e30` |
| `package.json` | 2257 | `b13d426e42a39b4f7cd72ef8296096bad66d12c412804aa4de71657b8f5e1543` |
| `postcss.config.mjs` | 319 | `dc978beee8c1406b9224da6b9ee85b1ed1b4dfd6f09be4c77808fe283ff40436` |
| `public/apple-touch-icon.png` | 816 | `a7cfb47445c73a303430318d1491e69782fe904222f4b3edb7193557d76c7857` |
| `public/icon.svg` | 348 | `cfe784d63ddb2a784a13e0bdebe8230b065ab68f6886ba487f396476fc077cf8` |
| `public/images/chef-portrait.jpg` | 815983 | `88fb1b913625d0d8577c43194e8cb31a66e075650266fd1f830caf5b8a474a73` |
| `public/images/cocktail-sommelier.jpg` | 856881 | `562f483587bac2e2da1912e9939240500a10edccf00f95b941898620926d8edb` |
| `public/images/dining-signature.jpg` | 795857 | `1f24b92c1ef2104a456ca2c5e2988c68c56abd52d0281460fb7689ec68eb126a` |
| `public/images/dish-celeriac.jpg` | 773524 | `14197ad7460dbec602fc9581c0ed44fd569eccd7cdc9ab8efc0982487228c40b` |
| `public/images/dish-dessert.jpg` | 860270 | `d52afc2b786ac335b9f28c5565d403b2ef315582575e6329c9d048d20a23e4c5` |
| `public/images/dish-turbot.jpg` | 731398 | `8e99310ca4c2be86c530b2c1a32e7de6946dabb9cc99432c497d4c3c69fb2d03` |
| `public/images/hero-grand-hotel.jpg` | 1089242 | `00a86297ed9a0029cf65d3c2096e1bc55cea980e998d9ba2a58a337a26767bad` |
| `public/images/spa-thermal.jpg` | 824208 | `31e521e4ddd1a11be05576f87f657e9a8d7f6910a9d526543ccc42484d5cce3e` |
| `public/images/suite-courtyard.jpg` | 871665 | `f638086acc46a08e2618ceed7334804878a79d184bc5551ac18bdd04d998e478` |
| `public/images/suite-penthouse.jpg` | 871366 | `24f0089dbf3d109f510adb4c3ada03258dbb68c18f824e422ad8ba63d35f5014` |
| `public/pwa-192x192.png` | 893 | `1ab54d2c38c3e5af0be8232fc80529bb5bbddedb1ea2f8081eb6cb2ad0a24e07` |
| `public/pwa-512x512.png` | 4261 | `ee5c9c6b1902f75a4490f3e4cf667a8e9047832a034ac0827b37b31b2c241274` |
| `public/pwa-maskable-512x512.png` | 4734 | `f3e84afb29ff32ad22742a382121fd69e212ebef45b0cb19e66c87989fa2fb5c` |
| `public/sw.js` | 1424 | `027e1ed465b7006adb5a5bb19f4ea1b76ec19be247d3f7bc0e1a101da8f99e48` |
| `README.md` | 4802 | `9a54c7c60adcfa54e3b03809bd3d412a2a6122ab9fa190bbcf96f8dcfec2025e` |
| `REGISTRATION_GUIDE.md` | 6441 | `2e1fb8b438b8f63f9fbaf4c731b8be7eb5fc200fdef36c65a10aa0636487cba2` |
| `scripts/apply-copyright-headers.mjs` | 3413 | `9e62e510914bf51f285547b92065b634654c3226211ac5413f0cc7523378c78d` |
| `scripts/generate-evidence-log.mjs` | 3625 | `2ff0588d609d7daa4a78a8d282a7184aefee1d58821e1f4897d612497ec31d75` |
| `scripts/generate-ip-evidence.mjs` | 22693 | `b59655042a55f6afb2fb30876f98c94be883c475efec7ecf30c8aef4df2212cd` |
| `scripts/generate-security-pack.mjs` | 11389 | `ffc974618afdbd865d0ba983ce8d0cbfed6212b4cad65bd67e154fe8e5506490` |
| `scripts/scan-permissible-use.mjs` | 10340 | `56181268a380976927313f529562cd4e42bcb62d3ba99a468a8f494bf17b7aa5` |
| `scripts/scan-secrets.mjs` | 5725 | `1ccda36363f32070af193eee268194d850719ba4b2324412b7b15a96468b73f1` |
| `security_spec.md` | 4861 | `f463ce4005c644467f0ef7cefbd04caa7bc20b2d975a0009e7af0f4ca8d2cafc` |
| `SECURITY.md` | 2138 | `df19d2924feedce5bd7071e8270467ea3b4263cc62cd4d9238619141a39fe770` |
| `security/DEPENDENCY_AUDIT.md` | 7324 | `84472b54887af29d49160a9f9efe82de7c7bfbb040894281df163f24bfce9a87` |
| `security/dependency-audit.json` | 11966 | `d5d076b1388278e7e5fe9a93f4482532ba9cfa005192eacb844dcc918c536438` |
| `security/permissible-use-scan.json` | 192570 | `858e55cd0611e9d50b90a963774cfb1151f7db0a05c6bfb3c99ef4fe6de10b1d` |
| `security/sbom.cdx.json` | 697148 | `dce69da0879d196907fdee84b3950e7126cba8d8b18dae822dc3cfdbe0846627` |
| `security/SECRETS_POLICY.md` | 3574 | `18f1d23dadf9894c40a3c72a212796e83a9e7b65a860fcf94bc42c50b79420ab` |
| `security/SECURITY_POLICY.md` | 3112 | `c08db2f1ed998973c8a2d9ea0d38f9e76b32a337890c28709dafee9a74a6251c` |
| `security/VULNERABILITY_DISCLOSURE.md` | 2715 | `edcb3884cdefde6926206177e200df41f3523c3b7351f8c52bb4a76c98637eab` |
| `shared/api/adapters/external-adapters.ts` | 14746 | `27ce05c44ed7d9a665e8e203c3c0809fee8ec1c18dd2ce3fb9127799d50d4533` |
| `shared/api/adapters/firebase-adapter.ts` | 33145 | `c7fa5361fa9547220a0c291494b3e28fdf41f387ce8258eb5083e4591dbb092a` |
| `shared/api/adapters/mock-adapter.ts` | 5655 | `3bbc1e2ca8b43dbbd50f9fb21692b4002766731d7fdaa7233671b2ae90f4d1a7` |
| `shared/api/adapters/mock-data.ts` | 36252 | `369dd5b22ff186d5f36135bf85764342d753438b539fbc930c69ff44e42e9c5c` |
| `shared/api/auth/AuthProvider.tsx` | 20168 | `a9e2e53ba33d9826a04e5c766c44a7d71fbd15b42211b81be459312259d28de5` |
| `shared/api/contracts/schemas.ts` | 12691 | `ff82933c85e86bdc275f3c4e9fd8dee959a07d9e810269e771c2608053706fa9` |
| `shared/api/dal/CartProvider.tsx` | 4974 | `749497909ab0f58b4379bc13bb1a00f3c311336e0087160862613f67fc4ce00e` |
| `shared/api/dal/field-mapper.ts` | 2652 | `bf8a42df016078c628dc56b7c161acc56c14950d00c5b170a9708e6d3de36133` |
| `shared/api/dal/PlatformDataProvider.tsx` | 11614 | `8225fcff03691a7d5f9547cbe4d6b19fa6fca4403e1e8a4ba594af0b126c3973` |
| `shared/api/dal/repository.ts` | 2245 | `44eb168253c89312dd227157a132d759302a59f2533ab1d73bc120c98494702a` |
| `shared/api/payments/payments.ts` | 2797 | `89c36bdfad151bb03d14008cb2dc362f77efc51d94badb00e90c759da158fad0` |
| `shared/api/rbac/rbac.ts` | 8437 | `f4b2ab3e2e4908abff33d18d68b035bb0441217ede970b289fdac4e04e72080e` |
| `shared/api/resilience/resilience.ts` | 6525 | `7549a0f6d9ee2e57a7f5c56ac3eae2c26f3b4ab323f56f19b05b60f52bcd3f56` |
| `shared/api/security/security.ts` | 1862 | `4518432ef5c7f18129c15dc5d650d71be489be37c88b0fac1955e80f3ac4e606` |
| `shared/config/env.ts` | 4260 | `3f57b2590cd5af6889ddb1991944bc70cbb0788f2e6510d278909f914b3304ba` |
| `shared/config/tenants.ts` | 3831 | `0647dbe06a84ad2695ee5cb3a650585d9751fb826a74ffe7046ee5d0b7d3dd4a` |
| `shared/config/third-party-controls.ts` | 3992 | `51f6e22bb4d7b98b1bd3fa72149fd1bea6cdfacdf77e60b2dda886c6e6a260a2` |
| `shared/firebase/admin-auth.ts` | 2397 | `e3bf41af3134742a9ea436989fd6117ff3cec657d693daddc72f21fdabfe7458` |
| `shared/firebase/client.ts` | 2853 | `44a60158f011d76131239a15b560b82c623a5ec58275d837c371723c97d7f86e` |
| `shared/firebase/ErrorBoundary.tsx` | 2490 | `7d538cb9f0cf8f220b59458ab2773df5bbaf0bbf4f9967c35a4952a9bf78db50` |
| `shared/firebase/firestore-rest.ts` | 12476 | `b793e4d330fc470e1fe29c83b7f8746c7dc2cec08baebd907fff62f8f20d2f22` |
| `shared/i18n/dictionaries.ts` | 3455 | `bfacd6df6bce4c9fb1ded08ef77b6a0d2e3f530630cc1bc089586f051c027227` |
| `shared/i18n/I18nProvider.tsx` | 1553 | `7b43afc22ed65b7572896f1d5131e65db35be80b9b557a0b10133b864b42ffca` |
| `shared/lib/email.ts` | 1987 | `fa204c129363e31b25051e09ccb065f4493c8c3980c65e87f1e86fe8050f3517` |
| `shared/lib/hospitality-math.ts` | 3541 | `af79e23047c63f41209c57f441fd7aff183a09cfc9867e656157e6a690d27d22` |
| `shared/lib/ip-protection.ts` | 3642 | `2f650b6f756ef45112e024b507035674d732d229ebec26cb124854eec9851d43` |
| `shared/lib/permissible-use.ts` | 4871 | `e38e8d9368c345b84ec802d36af12295852fbb5624feb28568847c891c571f62` |
| `shared/lib/request-security.ts` | 1139 | `393c5ea1a88611913639cad8b9df5d3ccb0357f1d4e442288e4dddc944addd1e` |
| `shared/pwa/PwaSupport.tsx` | 5667 | `48344633dead300b9f85096c5560733c01f5927203688f40f540fbeebbb156b3` |
| `shared/rum/RumObserver.tsx` | 1874 | `3230c9783aa3f6d8f65ecccc863826dcb498621c3b2b99b40e2e155ff07c5d6f` |
| `shared/seo/JsonLd.tsx` | 2333 | `2fbe0a8709af666159d0908883150d2537a26c6e89220b4f41e346463259b430` |
| `shared/theme/ThemeProvider.tsx` | 3249 | `2a789cb11a651c191520ec5505257f43c780f7a83db97c2b5ccfa359cbd761a6` |
| `shared/theme/tokens.ts` | 1470 | `fcc92ce9d3c884efaa678d096f0190cfea9321501e9a87737d2491c883be779b` |
| `src/assets/images/chef_portrait_1796160975162.jpg` | 815983 | `88fb1b913625d0d8577c43194e8cb31a66e075650266fd1f830caf5b8a474a73` |
| `src/assets/images/cocktail_sommelier_1796160977559.jpg` | 856881 | `562f483587bac2e2da1912e9939240500a10edccf00f95b941898620926d8edb` |
| `src/assets/images/dining_signature_dish_1796160975579.jpg` | 795857 | `1f24b92c1ef2104a456ca2c5e2988c68c56abd52d0281460fb7689ec68eb126a` |
| `src/assets/images/dish_celeriac_tasting_1796162038593.jpg` | 773524 | `14197ad7460dbec602fc9581c0ed44fd569eccd7cdc9ab8efc0982487228c40b` |
| `src/assets/images/dish_dessert_tart_1796162038151.jpg` | 860270 | `d52afc2b786ac335b9f28c5565d403b2ef315582575e6329c9d048d20a23e4c5` |
| `src/assets/images/dish_turbot_seafood_1796162037141.jpg` | 731398 | `8e99310ca4c2be86c530b2c1a32e7de6946dabb9cc99432c497d4c3c69fb2d03` |
| `src/assets/images/hero_grand_hotel_1796160974357.jpg` | 1089242 | `00a86297ed9a0029cf65d3c2096e1bc55cea980e998d9ba2a58a337a26767bad` |
| `src/assets/images/spa_thermal_sanctuary_1796160976464.jpg` | 824208 | `31e521e4ddd1a11be05576f87f657e9a8d7f6910a9d526543ccc42484d5cce3e` |
| `src/assets/images/suite_courtyard_junior_1796162038981.jpg` | 871665 | `f638086acc46a08e2618ceed7334804878a79d184bc5551ac18bdd04d998e478` |
| `src/assets/images/suite_penthouse_interior_1796160975140.jpg` | 871366 | `24f0089dbf3d109f510adb4c3ada03258dbb68c18f824e422ad8ba63d35f5014` |
| `TERMS_OF_COMMERCIAL_USE.md` | 3580 | `ff9c14657ab6f51df52a5924edf69afebeee374f520231730004fbaecdbca4a4` |
| `tests/firestore-rules-spec.test.ts` | 5557 | `e8c1376a140ae3b999fdcc4603a3b6774dffe86feaa2d853ea36a699c51f34d9` |
| `tests/firestore.rules.test.ts` | 6628 | `9516e5419f459d1efa0c96a14f69b2bb82658211ac36817fe8e34bbfdbd814d2` |
| `tests/hospitality-platform.test.ts` | 9012 | `ee971c00d3bf5cc6af39832dccca49ce146f9fa42327cf1349f8149c6b039f04` |
| `tests/permissible-use.test.ts` | 9236 | `b9b15e03ce3572b202f59f3bfe8a30651e5a2beaf77190c83fcc2750a6f8b2a1` |
| `tests/security-compliance.test.ts` | 7567 | `6013b34754ea01a8ef38dc21650bb7ea854762042021d166d55612315fdfbcbd` |
| `TRADEMARK_NOTICE.md` | 1978 | `43cc7ba104bb7193aacbbab7b9f810505113690788111b49d208a15117884d83` |
| `tsconfig.json` | 658 | `68015f80f40f7f7523e2575b8ddac5f410455a3a9148da9a037df33ed7193c8d` |
| `tsconfig.tsbuildinfo` | 192560 | `ccd7cda92533da0d5d04b65a6a64622da0fcf3f8a59e33b957a79d1e809285ce` |
| `vercel.json` | 445 | `5c3bc5eb919435e9039298f476c5d8614d119bed65e24a093714139eb7ba7fe7` |
| `widgets/admin/AdminConsoleWorkspace.tsx` | 11872 | `6c519ae89e6b7dbd8026d2fc1d14d4a4531b947b3c77de25dac626bef08d51be` |
| `widgets/home/PublicHomeExperience.tsx` | 27928 | `219833b58cfb5b0a043ebb116f98c26abe378dd090747a661715faa3d7100df9` |
| `widgets/shell/CommandPalette.tsx` | 5189 | `fda744bd77b6e7f07765205d5c22ed5b4b9dc8da08d3ea2765f538d46decad32` |
| `widgets/shell/GlobalShell.tsx` | 31730 | `b42f5b088d4b7282b202daf0c6930b306247435316cafe24e39194c6a6d0d81f` |
| `wrangler.toml` | 156 | `4e62b84d202cc58a1cc97d0f1aaf1507f610e86ecdef4fae8665c95d24d9ab06` |
