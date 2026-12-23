# Changelog

## [0.2.0](https://github.com/geolith/globe/compare/v0.3.23...v0.2.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* GlobePanel, GlobeTimeSlider, GlobeTimeSliderProps, WorkbenchLayerList, applyOpacity, applyVisibility and canSetOpacity are removed; use VMapPanel, VControlTime, useLayerControl with slotAdapter. Peer @geoql/v-maplibre ^4.1.0.

### Features

* an immersive layout, the map is the page (prototype, not released) ([cdd62bc](https://github.com/geolith/globe/commit/cdd62bcfedf1db99b9e5dbbe9ef3975b383cf922))
* an open area is the phone sheet's whole state, and a day strip ([ebb7f56](https://github.com/geolith/globe/commit/ebb7f56f009b31d19b60b0e4a2850b5b48c43d2f))
* build on @geoql/v-maplibre 4.1.0 (VMapPanel, VControlTime, layer adapters) ([5c2e0d5](https://github.com/geolith/globe/commit/5c2e0d5837626522899dafa9f7e1ef4619a1d124))
* **fixture:** mount TanStack devtools in development only ([42579f2](https://github.com/geolith/globe/commit/42579f27379eaf9d3ce7a7fe555b21ce0839d21e))
* immersive layout fixes: detail in the full sheet, wide time bar, country zoom by width ([3ff8861](https://github.com/geolith/globe/commit/3ff8861cf83f786c8b7f3787e83f35862bc8b8e5))
* map workbench parts (layer list, gallery, point panel, basemap card, stacking, view address, opacity bridge) ([7674c6e](https://github.com/geolith/globe/commit/7674c6e414de638aa5a6b479b04eec2822d28d31))
* one globe experience with a readable field, one thing at a time ([75c8f4d](https://github.com/geolith/globe/commit/75c8f4d1a081abd090d01a8f6993ef6b2ab67086))
* one globe experience with a readable field, one thing at a time ([4914dab](https://github.com/geolith/globe/commit/4914dab1594ce0c3c1b67816a241a2b0ec17283c))
* shell layer model (field, district, particles, outlines) and the map in the slot API ([b4083d9](https://github.com/geolith/globe/commit/b4083d9ccc2a66902c48e78338993b8503816707))
* **shell:** a High / Low readout, and a value chip at a desktop pointer ([c59a9c2](https://github.com/geolith/globe/commit/c59a9c2d97dcb8b5e55312098731ef02c26cc18a))
* **shell:** a High / Low readout, and a value chip at a desktop pointer ([1875b8b](https://github.com/geolith/globe/commit/1875b8b2e620df2b71c83436261f196258342d5d))
* the globe component, its state and its layers ([13acf02](https://github.com/geolith/globe/commit/13acf024b8851bd7ac4ef56f17b280f16a16117b))
* the host's call to action, the address of the view, and an opening on the country ([34b6fbe](https://github.com/geolith/globe/commit/34b6fbe608d10afaa635f47643d8470dd10679d2))
* the map shell (GlobeShell), the page on @geoql/v-maplibre (VMap, VSky, library controls) ([383ba9b](https://github.com/geolith/globe/commit/383ba9be4804164f2d0250790bdbc682ab3d4721))
* the map shell on @geoql/v-maplibre (VMap globe, library controls), GlobePanel, layer model, view state ([28fcd57](https://github.com/geolith/globe/commit/28fcd5790833c8d51bef8ac0c52e76f28ce020ed))
* use the tanstack stack in the demo app ([3546dfc](https://github.com/geolith/globe/commit/3546dfcb7297cfe1422fd70842df9400965f47bc))
* use the tanstack stack in the demo app ([820261c](https://github.com/geolith/globe/commit/820261c487f9c4ee32c485c7d248e06a5eec595f))
* workbench layer list, gallery, point panel and basemap card ([3cfbddb](https://github.com/geolith/globe/commit/3cfbddbb7314cb53c234f34cbb8d57d4def283f9))
* workbench opacity scales a layer's own paint ([f82e4cc](https://github.com/geolith/globe/commit/f82e4cc50a6d95ad7ded662b1e0df00097dbab0e))
* workbench stacking rule, view address and opacity bridge ([fa84e79](https://github.com/geolith/globe/commit/fa84e79d98053cb8845242f56b2f1915c0305270))


### Bug Fixes

* a country is looked at as a globe (curve and sky in view), with a Postel-forgiving search ([8770bb4](https://github.com/geolith/globe/commit/8770bb4cc686d94a90b9cd691d44e2899cb5c06f))
* a layer that is off shows no opacity, so the list stays short ([7323d8d](https://github.com/geolith/globe/commit/7323d8de99521762188b9818d8076832ad375e5a))
* an opaque legend, and on a phone the map has nothing on it ([17b5b0e](https://github.com/geolith/globe/commit/17b5b0e9faa96607ed005fba9e102a56ebe8d674))
* an opaque legend, and on a phone the map has nothing on it ([ef4e0e8](https://github.com/geolith/globe/commit/ef4e0e8fc5ed596c0ba0a817659c47ca37cf7d81))
* closing the map credit never moves the zoom and scale controls ([df90029](https://github.com/geolith/globe/commit/df90029f189204a6d1e81cd5de24efd46c21a5d3))
* closing the map credit never moves the zoom and scale controls ([4c2ee77](https://github.com/geolith/globe/commit/4c2ee776a3754e4106267fce46453584fd0781c6))
* day-first dates, peek-row play, chosen district above the sheet, themed time thumb ([256a3d8](https://github.com/geolith/globe/commit/256a3d807f3536aae916352ac485abcd62ccb44a))
* day-first dates, peek-row play, chosen district above the sheet, themed time thumb ([576735a](https://github.com/geolith/globe/commit/576735a6b48c62d77d38116c08954b2ec6ec5355))
* **deps:** @geoql/v-maplibre ^4.3.1 as the peer and dev range ([b99868a](https://github.com/geolith/globe/commit/b99868a947f5b5b6809cedcec0762e1f0ecf028e))
* **deps:** require @geoql/v-maplibre 4.2.1 (security fix) as the peer floor ([3e1e1a3](https://github.com/geolith/globe/commit/3e1e1a3477e7375a447fc63c2306c209c00247cd))
* drop the fixture tsconfig that needs a generated file ([910f7e3](https://github.com/geolith/globe/commit/910f7e352f0388d363318855519c54dbd48f80de))
* english place labels keep the style valid ([9533aac](https://github.com/geolith/globe/commit/9533aac4d0ef6294d5170c53588caa504ddfe014))
* english place labels keep the style valid ([90de245](https://github.com/geolith/globe/commit/90de24586c07c704bc0b84dd0c46e1819cecd4d0))
* export the frame, density and district helpers ([22359b6](https://github.com/geolith/globe/commit/22359b6fa062372a29b8d9cb51c21a61cce85443))
* **fixture:** no devtools node in production ([c7d33a2](https://github.com/geolith/globe/commit/c7d33a297929c980366bd1ddfd76d0e3b358e933))
* **globe:** keep an area asked for before its districts are on the map ([196814d](https://github.com/geolith/globe/commit/196814d3f64bd502766cc538f3373072194679b6))
* **globe:** meet the 24 px targets and leave one emphasis ([a89d3b2](https://github.com/geolith/globe/commit/a89d3b25dbfa139b707f1da54e5a39c73eac7b5b))
* **globe:** meet the 24 px targets and leave one emphasis ([a5e1ec6](https://github.com/geolith/globe/commit/a5e1ec69ebea4b39e5c6fb1b68ed494d8e718a4e))
* **globe:** mount the map outside the ResizeObserver callback ([f827763](https://github.com/geolith/globe/commit/f8277630c7d4134561f56cfbf55d54ae7b7036e1))
* **globe:** write the corner offsets in the next frame, not in the observer ([332a253](https://github.com/geolith/globe/commit/332a25343ede7a799cac8e53edb32cebc222e1a1))
* keep the fixture demo panes inside the phone viewport ([8b62a27](https://github.com/geolith/globe/commit/8b62a27e5e09359b38013bfc344ea18e34fc147c))
* keep the fixture demo panes inside the phone viewport ([de6d3ff](https://github.com/geolith/globe/commit/de6d3ff46d2fc211bb1c874577c6374888b6c6a0))
* light rain reads as rain over the sea, not as water ([15c0a49](https://github.com/geolith/globe/commit/15c0a4921870e989d41d49e8c04adf9cfb730be4))
* light rain reads as rain over the sea, not as water ([3eaae79](https://github.com/geolith/globe/commit/3eaae7983a5d27befb0aff7c36b87fc4b6ed7b68))
* mount the globe when the host gains a size ([b5c100b](https://github.com/geolith/globe/commit/b5c100b9c0ef0c0f2ef2e217aadc65ac99692aac))
* mount when the caller data becomes ready ([2faa305](https://github.com/geolith/globe/commit/2faa3057247c33c2f224938e10d245fe2c1e3030))
* nothing covers a map control; a far tap flies in to the place ([913dc8a](https://github.com/geolith/globe/commit/913dc8a3a30aa24fd7069a23dc3b23a55bbe5193))
* one map per globe, the field as the weather layer draws it ([6eb8dd1](https://github.com/geolith/globe/commit/6eb8dd157ba4b5324dfcdb5d1cc135fa0fd04a35))
* peers for the map library and reka-ui, nothing covers a map control, a far tap flies in ([b8c30e7](https://github.com/geolith/globe/commit/b8c30e7f033f70a8e67dcd9838b7554ba2ba8b38))
* place labels are English or absent on the globe ([026fbbb](https://github.com/geolith/globe/commit/026fbbbb4f58991946ba8681d5f2bc4d8cd0e775))
* place labels are English or absent on the globe ([07cb692](https://github.com/geolith/globe/commit/07cb6920a540da63292cdb6c5a3d811e20d16c78))
* **shell:** 0.3.11 — v-maplibre 4.3.1, phone sheet inset, play renders, district rebind ([a874e3c](https://github.com/geolith/globe/commit/a874e3cb8da778bfe98e680de414f0a087fdfbfa))
* **shell:** a chosen area fits above the phone sheet ([0c16684](https://github.com/geolith/globe/commit/0c166842406f832adaafd0be98d8f84450d35a99))
* **shell:** a chosen area fits above the phone sheet ([2225477](https://github.com/geolith/globe/commit/2225477d1e5a8a79446e31c5113d466f11f74498))
* **shell:** a day step never reloads the map's style ([f3fd807](https://github.com/geolith/globe/commit/f3fd807cc35eee8b712bcceaff532a2cafdd2fa8))
* **shell:** a day step never reloads the map's style ([bc9b770](https://github.com/geolith/globe/commit/bc9b77004e57ee49a9b665fe6ebd6508a5f78348))
* **shell:** a field switch never shows the old layer under the new name ([215c4ef](https://github.com/geolith/globe/commit/215c4ef02f62ea79b560f9838947eb04952bbbed))
* **shell:** keep the credit pill thin and the sheet's topic choices ([5013be4](https://github.com/geolith/globe/commit/5013be4b0f5333a8d949e240dfd59c5159353c05))
* **shell:** one phone control row and a 64 px sheet header for every host ([dcba525](https://github.com/geolith/globe/commit/dcba5251aa13ba21d50c46e5ebbde0bd888e68e6))
* **shell:** one-line map credit, a centred peek row, the five oceans in English ([0d88ec0](https://github.com/geolith/globe/commit/0d88ec03960e1e52bc57d5fd98da0cbe04dd63ea))
* **shell:** one-line map credit, a centred peek row, the five oceans in English ([b0a839a](https://github.com/geolith/globe/commit/b0a839a0249ebfa4df0ecc1281af4f75d96c79e8))
* **shell:** search above the panel, phone topics on the bar, area card above the controls ([b1f05a1](https://github.com/geolith/globe/commit/b1f05a18a1982126323e1e7ed6a27e283abedff2))
* **shell:** search above the panel, phone topics on the bar, area card above the controls ([6e09253](https://github.com/geolith/globe/commit/6e092536befb33c67151203e012f0253f281134e))
* **shell:** the country chip is a combobox; the grip is 44 px ([5373cbf](https://github.com/geolith/globe/commit/5373cbf68e09eb4ce0cd426fe6530417a442c528))
* **shell:** the country chip is a combobox; the grip is 44 px ([4a71865](https://github.com/geolith/globe/commit/4a71865d3fcda6d441ffa5bbc127678e48226318))
* **shell:** the globe stays above an open phone sheet ([f584765](https://github.com/geolith/globe/commit/f584765a104e036a87427e809e37ce607f64dd81))
* **shell:** the phone sheet keeps its choices with an area open ([19f5a95](https://github.com/geolith/globe/commit/19f5a958551a9d881a22bb257c30bc73217aca7a))
* **shell:** the phone sheet keeps its choices with an area open ([33432a7](https://github.com/geolith/globe/commit/33432a72585982ca59f1ec1bcf6bdfda3364df62))
* **shell:** the value under the pointer is a chip, and only on the Earth ([06843ed](https://github.com/geolith/globe/commit/06843ed983d7ffef9a50229aca10466855d88e9e))
* **shell:** undo the district bindings before a new style binds them again ([27d4aeb](https://github.com/geolith/globe/commit/27d4aeb1b2d0069e9f20811a8dcaa0beb9816032))
* the basemap card names its choice basemap, not the reserved style ([522566d](https://github.com/geolith/globe/commit/522566d619a70eb9317e2c6d7d389fdebaf81de9))
* the first day says where it starts, the credits have a place, models keep the date ([46fb63d](https://github.com/geolith/globe/commit/46fb63da196061b10ba09485e3a050c33aa0a4e9))
* the first day says where it starts, the credits have a place, models keep the date ([2251b75](https://github.com/geolith/globe/commit/2251b75542bf8e2901ec7e9c8d45fccef790c90c))
* the globe holds still on a known country, so a tap lands on it ([3bee6d7](https://github.com/geolith/globe/commit/3bee6d7c5588bd4d5526de5610287b2b9ab20324))
* the globe holds still on a known country, so a tap lands on it ([782b1fc](https://github.com/geolith/globe/commit/782b1fc5d49f4088d8a07a370c94572c8cd1c5e3))
* the map credit is open on load and collapses after 5 s or on a map interaction ([408dd76](https://github.com/geolith/globe/commit/408dd76581a037e75790df788b6f49f50800d622))
* the map credit is open on load and collapses after 5 s or on a map interaction ([85f9672](https://github.com/geolith/globe/commit/85f96722d1b2cf5a9c4207d3e0e1f9abaab7534a))
* the map credit starts closed (one tap opens it) ([f6f5964](https://github.com/geolith/globe/commit/f6f59642730a4c0120a1424d829083e359830481))
* the map credit starts closed (one tap opens it) ([82d4f46](https://github.com/geolith/globe/commit/82d4f4608c6f64e1d8405d019b45e38892950d48))
* the map library and reka-ui are peers, so a host never gets a second copy ([c0a6a34](https://github.com/geolith/globe/commit/c0a6a34ee79824ef1d275576d32a00d6c7895e75))
* the map mounts from a size watcher, and status is the map's own ([267e326](https://github.com/geolith/globe/commit/267e3265bfb74c7b5dbb80b60e660edd8f799ded))
* the map names its sources on the map (compact credit) ([9c1e7c9](https://github.com/geolith/globe/commit/9c1e7c90bed6a336958360aa13d217b477c85dfc))
* the map names its sources on the map (compact credit) ([01a253f](https://github.com/geolith/globe/commit/01a253f26c9ebde4545e0fdf02812ee326464e5f))
* the phone sheet shows an open area alone, and particles keep their trails ([cddd8ae](https://github.com/geolith/globe/commit/cddd8ae23b0385bd8430f4bc7020d8387a9b3bc6))
* the public facts guard joins its email needle instead of spelling it ([cf14ebf](https://github.com/geolith/globe/commit/cf14ebf10c4669788e9eeb5f10030018902d0a7c))
* the public facts guard joins its email needle instead of spelling it ([262db44](https://github.com/geolith/globe/commit/262db44d6eaaabac0ed83fcf4cfbc68c2aeb4def))
* the shell loads under plain Node, keeps data-globe-status, exports the layer model ([dd17c5a](https://github.com/geolith/globe/commit/dd17c5a649e9a767cb901e59df5102b79ced5585))
* v-maplibre 4.2.1 (security) as the peer floor; one phone control row and sheet header ([e0676d0](https://github.com/geolith/globe/commit/e0676d07fe0ac3716e3a62b44b9b902cbc4f5210))
* watch the host size in the composable, not only in the canvas ([f8d0bfb](https://github.com/geolith/globe/commit/f8d0bfb9ec44dda71b4890676c5fd1e59626aebf))
* wind particles keep their trails on an opacity change ([d3d39ba](https://github.com/geolith/globe/commit/d3d39ba7b15464bcd4c6c23d842393c90782d84c))
* wind strokes are fainter, shorter and fade faster ([344256b](https://github.com/geolith/globe/commit/344256b8312b0f6fd67500d30c009ab197bf9acd))
* wind strokes are fainter, shorter and fade faster ([eca0db0](https://github.com/geolith/globe/commit/eca0db05e99569b158908955d5fba30bd6ca1359))
* wind strokes read on a light basemap ([90c4295](https://github.com/geolith/globe/commit/90c429525a28b7636a3a227e2f5f7ca578adfaef))
* wind strokes read on a light basemap ([18ea7e6](https://github.com/geolith/globe/commit/18ea7e668459c17f802c83bd139e2a96638e0b95))
* **workbench:** equal day columns with values of four characters or fewer ([fa47b49](https://github.com/geolith/globe/commit/fa47b4964aca584a8a2fcf2925b7d2c187129df7))
* **workbench:** one tab style for every choice of a few ([7b5eed7](https://github.com/geolith/globe/commit/7b5eed7ed81b9be469a19d65b2d6fa386ff48ea2))
* **workbench:** one tab style for every choice of a few ([f08e959](https://github.com/geolith/globe/commit/f08e959efa97d526add997190fd27c0b86928ea5))
* **workbench:** one whole eye and one crossed eye in the layer list ([b4838d9](https://github.com/geolith/globe/commit/b4838d9bd2c1e736b3bae637fc79d5cced37be43))


### Performance Improvements

* **shell:** playing re-renders the shell per day, not per frame ([181d7b4](https://github.com/geolith/globe/commit/181d7b4f09da3df4d4ce3203552d0a05400b7d36))


### Documentation

* **deps:** record the 20 Dec TypeScript 7.1 re-test ([64ce05c](https://github.com/geolith/globe/commit/64ce05cacc49b56f1d613d0b391802a3ea5f1f1a))
* **deps:** record the 20 Dec TypeScript 7.1 re-test ([38093e8](https://github.com/geolith/globe/commit/38093e890b3874c674c290db4262e992ce267094))
* **deps:** record why typescript stays 6.0.3 ([8384913](https://github.com/geolith/globe/commit/8384913fd713a69a361a9b6a3915c3b9d5415318))
* **readme:** list every peer in the install step ([9f7390b](https://github.com/geolith/globe/commit/9f7390bf5afa4c53796c529e00cf14a16ec52815))
* **readme:** list every peer in the install step ([cb1e3d5](https://github.com/geolith/globe/commit/cb1e3d5d297acc85fa8af46c404858acb5bb2a8c))
* **readme:** point the gate at CI, which runs for this repo ([c481f10](https://github.com/geolith/globe/commit/c481f10fbf62ac040d6952f234b88ca48f87db50))
* **readme:** point the gate at CI, which runs for this repo ([bb87763](https://github.com/geolith/globe/commit/bb8776303962bb8f60b15eed4c36075a376656f2))
* state the leak guard and its closed allowlist ([67ab093](https://github.com/geolith/globe/commit/67ab093c56193f009f493db40e061dca2114bc78))
* sync the house rules block ([ceed02e](https://github.com/geolith/globe/commit/ceed02e38d90d08adfce7e3014752f7f42855da2))
* sync the house rules block ([4c9c2f7](https://github.com/geolith/globe/commit/4c9c2f7d65a74213028e813d16f2d183179284b4))


### Miscellaneous

* **agents:** sync the house block to v=0caffa63 ([3385bee](https://github.com/geolith/globe/commit/3385beec1c0ee4037694c455a6feae4e02cccc46))
* **agents:** sync the house block to v=0caffa63 ([1fde6d6](https://github.com/geolith/globe/commit/1fde6d67877d1a145b5ec17fc1396b7bc7a253de))
* **agents:** the house asks for a blast radius before the change ([ecd7640](https://github.com/geolith/globe/commit/ecd76408e8cab92a39fc83155f247e3ce5c75523))
* **agents:** the house asks for a blast radius before the change ([c7caeb9](https://github.com/geolith/globe/commit/c7caeb901ebfe2f57ce38c655ec86442d54eaecc))
* **ci:** replace the release PR robot header and footer ([25a0b8e](https://github.com/geolith/globe/commit/25a0b8e4c8c5aba01c55284ec2071efce491d2c1))
* **ci:** replace the release PR robot header and footer ([483406e](https://github.com/geolith/globe/commit/483406eb07bad75a28e365fff15dcf8f603f915d))
* **deps:** every dependency on its latest release ([cd6ad3c](https://github.com/geolith/globe/commit/cd6ad3ca518cdebe5a9e821a25052f2f20103e5d))
* **deps:** every dependency on its latest release ([8798023](https://github.com/geolith/globe/commit/8798023e4924b041f6b59c1e113204e73461d2c6))
* **deps:** every dependency on its latest release ([0a856fd](https://github.com/geolith/globe/commit/0a856fd73197617c861397797e77eede69b66e8b))
* **deps:** every dependency on its latest release ([498e85b](https://github.com/geolith/globe/commit/498e85bf722d63851a3c7c823cc4addf74934058))
* **deps:** every dependency on its newest release ([02532f6](https://github.com/geolith/globe/commit/02532f6c77edfa2d640ffa2831a0ed28ec45b0b9))
* **deps:** every dependency on its newest release ([5488ed7](https://github.com/geolith/globe/commit/5488ed75e6d4cc124068e95a30408d820e2e4b3b))
* **deps:** every dependency on its newest release ([af0bebc](https://github.com/geolith/globe/commit/af0bebcec46bc5dac721dc621538b09f7953ad02))
* **deps:** every dependency on its newest release ([7a2815b](https://github.com/geolith/globe/commit/7a2815b3d6dddc36988b9879f4b4de2ab58f6dcc))
* **deps:** every dependency on its newest release ([c3401b0](https://github.com/geolith/globe/commit/c3401b0a86f236f86352c00ff2753851cbc1772f))
* **deps:** every dependency on its newest release ([2b81acb](https://github.com/geolith/globe/commit/2b81acb9ae441d7b14f5cc1d7b4fd1ff02220e82))
* **deps:** every dependency on its newest release, h3 v2 and TypeScript 7 held ([b16379f](https://github.com/geolith/globe/commit/b16379f9365f7cae79eb123e24e838fa3cd04c25))
* **deps:** every dependency on its newest release, h3 v2 and TypeScript 7 held ([308029c](https://github.com/geolith/globe/commit/308029c6791db63907422df5e1759ff905a032cd))
* **deps:** maplibre-gl-weather 0.2.5 ([5354b58](https://github.com/geolith/globe/commit/5354b58a811f527607c181b3121f52efb638eeff))
* **deps:** nuxt 5.0.0-alpha.0 in the fixture, Nitro v3 ([cefdafa](https://github.com/geolith/globe/commit/cefdafac73d5d7beeefbb68160f76e1c831037e3))
* **deps:** nuxt 5.0.0-alpha.0 in the fixture, Nitro v3 ([7eb42aa](https://github.com/geolith/globe/commit/7eb42aaca8f3d80b366a640e5e63df7e457cc7b2))
* **deps:** one dependabot group per ecosystem ([8ef2d6b](https://github.com/geolith/globe/commit/8ef2d6bace9d7b2c4b6ec029b56ae0f5c635e758))
* **deps:** one dependabot group per ecosystem ([fc1ca95](https://github.com/geolith/globe/commit/fc1ca95a2f2b97a009d2ad72200f5a596c2f71eb))
* **deps:** record the h3 release in minimumReleaseAgeExclude ([e6391d2](https://github.com/geolith/globe/commit/e6391d2e24950deb138676eaa76c911540a0316d))
* **deps:** take the newest released dependencies ([9d41b85](https://github.com/geolith/globe/commit/9d41b857e605b525fe2d73f6ba03bbf632f83dfe))
* **deps:** take the newest released dependencies ([8191896](https://github.com/geolith/globe/commit/8191896bab41fe1f8f076dbedb6809b6c5c55e6b))
* **deps:** vite-plus 1.10.0 with the core it requires ([43e7c77](https://github.com/geolith/globe/commit/43e7c775492a9057d89730a91650f90463b20a5d))
* **deps:** vite-plus and its vite core as caret ranges ([4866740](https://github.com/geolith/globe/commit/4866740d57e941f0b3c448e000802eb29d00f8cd))
* **deps:** vite-plus and its vite core as caret ranges ([9898a45](https://github.com/geolith/globe/commit/9898a45c7e2d774fc83460e8f129806e251b1161))
* **deps:** vue-tsc on its latest release ([9e00f07](https://github.com/geolith/globe/commit/9e00f07739d776e6b1cd384b6ce55ff6f9329f13))
* **main:** release 0.2.0 ([c663aed](https://github.com/geolith/globe/commit/c663aed6b139390c6db652728534c3832573b4c5))
* **main:** release 0.2.0 ([a8928b9](https://github.com/geolith/globe/commit/a8928b9e4db3a8f2482599a8b640b40bc1bd483d))
* **main:** release 0.2.1 ([2f4f8df](https://github.com/geolith/globe/commit/2f4f8dfa65351c712ae7053b58cdd93b7152d4c3))
* **main:** release 0.2.1 ([68bc290](https://github.com/geolith/globe/commit/68bc29081aa6de0f7bebfa42844c6abec976760c))
* **main:** release 0.2.10 ([5304845](https://github.com/geolith/globe/commit/5304845a4bf35d886079c23b1106992a4b968d32))
* **main:** release 0.2.10 ([dc2295e](https://github.com/geolith/globe/commit/dc2295e35208ac011dc7619884b34ea34336ef2b))
* **main:** release 0.2.11 ([734d1dd](https://github.com/geolith/globe/commit/734d1ddb7d11894025417b5876268c36081e6e7e))
* **main:** release 0.2.11 ([45c7d5c](https://github.com/geolith/globe/commit/45c7d5ceb34f93eaf79990088052ce59700f7d91))
* **main:** release 0.2.12 ([266e222](https://github.com/geolith/globe/commit/266e22233110eed2b46e280491deb559bb217f05))
* **main:** release 0.2.12 ([4b80ac6](https://github.com/geolith/globe/commit/4b80ac6d0a2ed2b126ed4030c477b43590d6bd42))
* **main:** release 0.2.13 ([b615424](https://github.com/geolith/globe/commit/b615424063778055fa5df0fe7702857476474f74))
* **main:** release 0.2.13 ([a95e80e](https://github.com/geolith/globe/commit/a95e80ea8f2351b7861d70f13463930e79d2f600))
* **main:** release 0.2.14 ([b75a41d](https://github.com/geolith/globe/commit/b75a41d11cdf9800274a8708ea1973c3386a1ea3))
* **main:** release 0.2.14 ([a0b45b2](https://github.com/geolith/globe/commit/a0b45b2266e0787beb3e9c429d6bba74da6b05f7))
* **main:** release 0.2.15 ([ac601f6](https://github.com/geolith/globe/commit/ac601f6aed4026ffc968c00f4b6bcd6cff215f6c))
* **main:** release 0.2.15 ([00c0752](https://github.com/geolith/globe/commit/00c0752e46601c4e1c0a2c5a82ddd48522af677e))
* **main:** release 0.2.16 ([c01bab4](https://github.com/geolith/globe/commit/c01bab402eabe8b3c88a5d7980dd0255be0844c7))
* **main:** release 0.2.16 ([963dd86](https://github.com/geolith/globe/commit/963dd8618c902db09ad794be1d58c6d89f76d658))
* **main:** release 0.2.17 ([184746a](https://github.com/geolith/globe/commit/184746a85607cdecc590c68e30c1a07b5bacb915))
* **main:** release 0.2.17 ([54c9ba3](https://github.com/geolith/globe/commit/54c9ba3b1b8ce8e760afaccbf9e884f6695ccdfc))
* **main:** release 0.2.2 ([2895b7e](https://github.com/geolith/globe/commit/2895b7e73ed51775597256eb5692eaced53af419))
* **main:** release 0.2.2 ([566694d](https://github.com/geolith/globe/commit/566694dd23d856eb89f4f5a0940e014e59cb72f8))
* **main:** release 0.2.3 ([476b744](https://github.com/geolith/globe/commit/476b7441518126b799c70765d89f7738e57c002a))
* **main:** release 0.2.3 ([1ae297f](https://github.com/geolith/globe/commit/1ae297fdbdfa28ed0cca2c59a4d274fb7fc1cb57))
* **main:** release 0.2.4 ([ce8bcd7](https://github.com/geolith/globe/commit/ce8bcd7f8bf3c817dede53ba4b98cb64c636a56b))
* **main:** release 0.2.4 ([92b21de](https://github.com/geolith/globe/commit/92b21def7e6e47535e8590c2f914dbca937be60c))
* **main:** release 0.2.5 ([a4abdb7](https://github.com/geolith/globe/commit/a4abdb73534f6a51d386c50ee7faef141b43a0bf))
* **main:** release 0.2.5 ([7113e26](https://github.com/geolith/globe/commit/7113e26364c00ef2e5d36ef12ff9549eb5f0bf59))
* **main:** release 0.2.6 ([31366fa](https://github.com/geolith/globe/commit/31366fac54f5963fc5890e151835783a3bc3a72f))
* **main:** release 0.2.6 ([d99a758](https://github.com/geolith/globe/commit/d99a758b0625e5aec3704ee16a8e44568d7b97fa))
* **main:** release 0.2.7 ([fad33de](https://github.com/geolith/globe/commit/fad33de870604dfa1b9bc8feb2bc275219f7da61))
* **main:** release 0.2.7 ([ff41f0e](https://github.com/geolith/globe/commit/ff41f0efa1168ad35754a46dd30c9ee2437a8746))
* **main:** release 0.2.8 ([98f7a7f](https://github.com/geolith/globe/commit/98f7a7fdf57d99d7707b50d29cd9551fc2d20086))
* **main:** release 0.2.8 ([58ea5e2](https://github.com/geolith/globe/commit/58ea5e2ecf94dab5ae32786042307c9181ee5100))
* **main:** release 0.2.9 ([db28891](https://github.com/geolith/globe/commit/db2889132beb9f75a1bfc8a5435b82293c438daf))
* **main:** release 0.2.9 ([684f1f7](https://github.com/geolith/globe/commit/684f1f7b612706c71b3d88a46cb96d17b96547ff))
* **main:** release 0.3.0 ([5ee5847](https://github.com/geolith/globe/commit/5ee5847cb9a26f2e852154ddda0932966f573dd5))
* **main:** release 0.3.0 ([7335791](https://github.com/geolith/globe/commit/7335791f251af5bca0a8d3e9eeba276a02389615))
* **main:** release 0.3.1 ([4ba0fd2](https://github.com/geolith/globe/commit/4ba0fd219f5b10c8c9cea3d4cc93f35b07c339bc))
* **main:** release 0.3.1 ([0850191](https://github.com/geolith/globe/commit/0850191845299a04c5deb896eb8ffd9c80299357))
* **main:** release 0.3.10 ([d63fdbd](https://github.com/geolith/globe/commit/d63fdbdbb6d4d84eb0df769bf7d5e4fc347c770e))
* **main:** release 0.3.10 ([f004dc7](https://github.com/geolith/globe/commit/f004dc70f20a80c45544d8a40639e6fae06f5ffe))
* **main:** release 0.3.11 ([0a2992c](https://github.com/geolith/globe/commit/0a2992ccfe6a907f9e3fb3e4d7c7af2c79785982))
* **main:** release 0.3.11 ([e55c96e](https://github.com/geolith/globe/commit/e55c96e1a1f5fa41619d05323c5446643841499c))
* **main:** release 0.3.12 ([5fd822a](https://github.com/geolith/globe/commit/5fd822a149b76b763578453da6e890d7c3cc9053))
* **main:** release 0.3.12 ([9788e42](https://github.com/geolith/globe/commit/9788e4231d5c813a386c31bedc234e0951191bd3))
* **main:** release 0.3.13 ([5486314](https://github.com/geolith/globe/commit/548631447c0893e95965250882bd3f0c1926f645))
* **main:** release 0.3.13 ([57c67f9](https://github.com/geolith/globe/commit/57c67f9f69b0ce4048b937f5ae95dc6c0bd2b884))
* **main:** release 0.3.14 ([f0a7d93](https://github.com/geolith/globe/commit/f0a7d9359d96a5032dee6707326ccaa0019663d6))
* **main:** release 0.3.14 ([9bdab0a](https://github.com/geolith/globe/commit/9bdab0aa81606b46ac3d44545df04127d0a56e84))
* **main:** release 0.3.15 ([693a3ca](https://github.com/geolith/globe/commit/693a3ca9814551c8774e3a02bf222605c8bba9b4))
* **main:** release 0.3.15 ([adac053](https://github.com/geolith/globe/commit/adac053432e53953527ed21c76a0aefc58c2bfaf))
* **main:** release 0.3.16 ([98a045a](https://github.com/geolith/globe/commit/98a045aa2bb5358454cb0d4768d809d6d12dcd88))
* **main:** release 0.3.16 ([aabd1d8](https://github.com/geolith/globe/commit/aabd1d8d2315adf6f3ffb53052424e341e0e9485))
* **main:** release 0.3.17 ([180e72f](https://github.com/geolith/globe/commit/180e72fe6460d270307226c85f77156c13fbff1d))
* **main:** release 0.3.17 ([981a6f9](https://github.com/geolith/globe/commit/981a6f95a8d61af2fb4219f4cfca5dee49632cd4))
* **main:** release 0.3.18 ([bdf08e5](https://github.com/geolith/globe/commit/bdf08e57fa7f3f4596a647d505c2f7e46bc8232b))
* **main:** release 0.3.18 ([7d604bc](https://github.com/geolith/globe/commit/7d604bc33628afa4ae595af59e1272428e8fc9b0))
* **main:** release 0.3.19 ([1706682](https://github.com/geolith/globe/commit/17066826a5859022a557d137f38b19cfbf5683d6))
* **main:** release 0.3.19 ([1fa0e69](https://github.com/geolith/globe/commit/1fa0e6980718ccf1400b1d4dd04d8dca2c394f3a))
* **main:** release 0.3.2 ([7ee61f0](https://github.com/geolith/globe/commit/7ee61f04629a97deb2e3adbf07e2691686e71005))
* **main:** release 0.3.2 ([bcf3214](https://github.com/geolith/globe/commit/bcf3214cba99d025e4fafce27eb2a772b677b7c7))
* **main:** release 0.3.20 ([7d11743](https://github.com/geolith/globe/commit/7d11743411aa6ada26851ac00b9ad943c6eedd8c))
* **main:** release 0.3.20 ([12f5761](https://github.com/geolith/globe/commit/12f5761ecf14fc72b7975e3cbed93d28b5b09082))
* **main:** release 0.3.21 ([8fe16cb](https://github.com/geolith/globe/commit/8fe16cbcb76bc31c0b61ff9dcd04c122a7d81665))
* **main:** release 0.3.22 ([85df53d](https://github.com/geolith/globe/commit/85df53db0007d162fa606205221688e748c4e20b))
* **main:** release 0.3.23 ([2f23b64](https://github.com/geolith/globe/commit/2f23b64f52c90d9a45bd0e19d2f286731607fc6b))
* **main:** release 0.3.3 ([4faf054](https://github.com/geolith/globe/commit/4faf0544936db6cc571bbb6ac46288aa35ad5c89))
* **main:** release 0.3.3 ([2760b85](https://github.com/geolith/globe/commit/2760b85d02e74aeb86377de8b8287cd237b56868))
* **main:** release 0.3.4 ([e5be892](https://github.com/geolith/globe/commit/e5be89214cf39de51204e14553c87990cd82d1b3))
* **main:** release 0.3.4 ([136813b](https://github.com/geolith/globe/commit/136813bf9eed5b639dd284b91b1774f47ea60e19))
* **main:** release 0.3.5 ([a1242e8](https://github.com/geolith/globe/commit/a1242e84b1f62930a20e4584b17aba3e59a8a665))
* **main:** release 0.3.5 ([776a734](https://github.com/geolith/globe/commit/776a734514c3920adfb4c811504a132882527038))
* **main:** release 0.3.6 ([d66671c](https://github.com/geolith/globe/commit/d66671c5d2a021a2ffc7631cc262f9599ff9e909))
* **main:** release 0.3.6 ([a4a1644](https://github.com/geolith/globe/commit/a4a16448e34f7f0ad0649af30e30a46d956b80b0))
* **main:** release 0.3.7 ([d7c11f7](https://github.com/geolith/globe/commit/d7c11f72204491ae962bc5dfc9bda7531c39dd1e))
* **main:** release 0.3.7 ([4ac27e8](https://github.com/geolith/globe/commit/4ac27e807286dc4b48fb21b30c90d0ba29a2fcd0))
* **main:** release 0.3.8 ([ac7b657](https://github.com/geolith/globe/commit/ac7b657ddc3db13da05ece370a1c8c453e585a57))
* **main:** release 0.3.8 ([120cb99](https://github.com/geolith/globe/commit/120cb994bd7f47afb01448add730b6f188612c46))
* **main:** release 0.3.9 ([01e0454](https://github.com/geolith/globe/commit/01e0454af35cdbf47f95df1cfe2c936876b8cb52))
* **main:** release 0.3.9 ([d5f8ea7](https://github.com/geolith/globe/commit/d5f8ea737225f3818ef23ee6232d22caec45d506))
* refuse a commit message that credits an AI ([1f737f4](https://github.com/geolith/globe/commit/1f737f41f23db28d473cda1489fdf86e3b2e629b))
* refuse a commit message that credits an AI ([286f243](https://github.com/geolith/globe/commit/286f243b7751072d52207660a03353d7b4eb1b11))
* release 0.2.0 ([5094584](https://github.com/geolith/globe/commit/5094584e34a72cdf90d8620d3e994e1bc6a0a693))
* release 0.2.0 ([d428db6](https://github.com/geolith/globe/commit/d428db691c1d7279dee8b1a8cd406a86ddf904b9))
* the repo's gates and PR templates ([3a6bbb7](https://github.com/geolith/globe/commit/3a6bbb7be614568ab74a2ce15536cb33a6bb5144))


### Code Refactoring

* components are SFCs, typechecked with vue-tsc ([dcdaaa4](https://github.com/geolith/globe/commit/dcdaaa46f160affdf2170a5e2abf9970d042eec9))

## [0.3.23](https://github.com/geolith/globe/compare/v0.3.22...v0.3.23) (2026-12-22)


### Bug Fixes

* **globe:** keep an area asked for before its districts are on the map ([196814d](https://github.com/geolith/globe/commit/196814d3f64bd502766cc538f3373072194679b6))

## [0.3.22](https://github.com/geolith/globe/compare/v0.3.21...v0.3.22) (2026-12-22)


### Features

* **fixture:** mount TanStack devtools in development only ([42579f2](https://github.com/geolith/globe/commit/42579f27379eaf9d3ce7a7fe555b21ce0839d21e))


### Bug Fixes

* **fixture:** no devtools node in production ([c7d33a2](https://github.com/geolith/globe/commit/c7d33a297929c980366bd1ddfd76d0e3b358e933))
* **globe:** mount the map outside the ResizeObserver callback ([f827763](https://github.com/geolith/globe/commit/f8277630c7d4134561f56cfbf55d54ae7b7036e1))
* **globe:** write the corner offsets in the next frame, not in the observer ([332a253](https://github.com/geolith/globe/commit/332a25343ede7a799cac8e53edb32cebc222e1a1))
* **shell:** the value under the pointer is a chip, and only on the Earth ([06843ed](https://github.com/geolith/globe/commit/06843ed983d7ffef9a50229aca10466855d88e9e))
* **workbench:** equal day columns with values of four characters or fewer ([fa47b49](https://github.com/geolith/globe/commit/fa47b4964aca584a8a2fcf2925b7d2c187129df7))
* **workbench:** one whole eye and one crossed eye in the layer list ([b4838d9](https://github.com/geolith/globe/commit/b4838d9bd2c1e736b3bae637fc79d5cced37be43))

## [0.3.21](https://github.com/geolith/globe/compare/v0.3.20...v0.3.21) (2026-12-21)


### Bug Fixes

* **shell:** keep the credit pill thin and the sheet's topic choices ([5013be4](https://github.com/geolith/globe/commit/5013be4b0f5333a8d949e240dfd59c5159353c05))


### Documentation

* state the leak guard and its closed allowlist ([67ab093](https://github.com/geolith/globe/commit/67ab093c56193f009f493db40e061dca2114bc78))


### Miscellaneous

* **deps:** vue-tsc on its latest release ([9e00f07](https://github.com/geolith/globe/commit/9e00f07739d776e6b1cd384b6ce55ff6f9329f13))

## [0.3.20](https://github.com/geolith/globe/compare/v0.3.19...v0.3.20) (2026-12-20)


### Features

* use the tanstack stack in the demo app ([3546dfc](https://github.com/geolith/globe/commit/3546dfcb7297cfe1422fd70842df9400965f47bc))
* use the tanstack stack in the demo app ([820261c](https://github.com/geolith/globe/commit/820261c487f9c4ee32c485c7d248e06a5eec595f))


### Bug Fixes

* drop the fixture tsconfig that needs a generated file ([910f7e3](https://github.com/geolith/globe/commit/910f7e352f0388d363318855519c54dbd48f80de))
* **globe:** meet the 24 px targets and leave one emphasis ([a89d3b2](https://github.com/geolith/globe/commit/a89d3b25dbfa139b707f1da54e5a39c73eac7b5b))
* **globe:** meet the 24 px targets and leave one emphasis ([a5e1ec6](https://github.com/geolith/globe/commit/a5e1ec69ebea4b39e5c6fb1b68ed494d8e718a4e))
* keep the fixture demo panes inside the phone viewport ([8b62a27](https://github.com/geolith/globe/commit/8b62a27e5e09359b38013bfc344ea18e34fc147c))
* keep the fixture demo panes inside the phone viewport ([de6d3ff](https://github.com/geolith/globe/commit/de6d3ff46d2fc211bb1c874577c6374888b6c6a0))


### Documentation

* **deps:** record the 20 Dec TypeScript 7.1 re-test ([64ce05c](https://github.com/geolith/globe/commit/64ce05cacc49b56f1d613d0b391802a3ea5f1f1a))
* **deps:** record the 20 Dec TypeScript 7.1 re-test ([38093e8](https://github.com/geolith/globe/commit/38093e890b3874c674c290db4262e992ce267094))


### Miscellaneous

* **ci:** replace the release PR robot header and footer ([25a0b8e](https://github.com/geolith/globe/commit/25a0b8e4c8c5aba01c55284ec2071efce491d2c1))
* **ci:** replace the release PR robot header and footer ([483406e](https://github.com/geolith/globe/commit/483406eb07bad75a28e365fff15dcf8f603f915d))
* **deps:** every dependency on its newest release ([02532f6](https://github.com/geolith/globe/commit/02532f6c77edfa2d640ffa2831a0ed28ec45b0b9))
* **deps:** every dependency on its newest release ([5488ed7](https://github.com/geolith/globe/commit/5488ed75e6d4cc124068e95a30408d820e2e4b3b))
* **deps:** every dependency on its newest release ([af0bebc](https://github.com/geolith/globe/commit/af0bebcec46bc5dac721dc621538b09f7953ad02))
* **deps:** every dependency on its newest release ([7a2815b](https://github.com/geolith/globe/commit/7a2815b3d6dddc36988b9879f4b4de2ab58f6dcc))
* **deps:** record the h3 release in minimumReleaseAgeExclude ([e6391d2](https://github.com/geolith/globe/commit/e6391d2e24950deb138676eaa76c911540a0316d))
* **deps:** vite-plus and its vite core as caret ranges ([4866740](https://github.com/geolith/globe/commit/4866740d57e941f0b3c448e000802eb29d00f8cd))
* **deps:** vite-plus and its vite core as caret ranges ([9898a45](https://github.com/geolith/globe/commit/9898a45c7e2d774fc83460e8f129806e251b1161))

## [0.3.19](https://github.com/geolith/globe/compare/v0.3.18...v0.3.19) (2026-12-18)


### Documentation

* sync the house rules block ([ceed02e](https://github.com/geolith/globe/commit/ceed02e38d90d08adfce7e3014752f7f42855da2))
* sync the house rules block ([4c9c2f7](https://github.com/geolith/globe/commit/4c9c2f7d65a74213028e813d16f2d183179284b4))


### Miscellaneous

* **deps:** every dependency on its newest release ([c3401b0](https://github.com/geolith/globe/commit/c3401b0a86f236f86352c00ff2753851cbc1772f))
* **deps:** every dependency on its newest release ([2b81acb](https://github.com/geolith/globe/commit/2b81acb9ae441d7b14f5cc1d7b4fd1ff02220e82))
* **deps:** nuxt 5.0.0-alpha.0 in the fixture, Nitro v3 ([cefdafa](https://github.com/geolith/globe/commit/cefdafac73d5d7beeefbb68160f76e1c831037e3))
* **deps:** nuxt 5.0.0-alpha.0 in the fixture, Nitro v3 ([7eb42aa](https://github.com/geolith/globe/commit/7eb42aaca8f3d80b366a640e5e63df7e457cc7b2))
* refuse a commit message that credits an AI ([1f737f4](https://github.com/geolith/globe/commit/1f737f41f23db28d473cda1489fdf86e3b2e629b))
* refuse a commit message that credits an AI ([286f243](https://github.com/geolith/globe/commit/286f243b7751072d52207660a03353d7b4eb1b11))

## [0.3.18](https://github.com/geolith/globe/compare/v0.3.17...v0.3.18) (2026-12-14)


### Documentation

* **readme:** list every peer in the install step ([9f7390b](https://github.com/geolith/globe/commit/9f7390bf5afa4c53796c529e00cf14a16ec52815))
* **readme:** list every peer in the install step ([cb1e3d5](https://github.com/geolith/globe/commit/cb1e3d5d297acc85fa8af46c404858acb5bb2a8c))


### Miscellaneous

* **deps:** every dependency on its latest release ([0a856fd](https://github.com/geolith/globe/commit/0a856fd73197617c861397797e77eede69b66e8b))
* **deps:** every dependency on its latest release ([498e85b](https://github.com/geolith/globe/commit/498e85bf722d63851a3c7c823cc4addf74934058))
* **deps:** every dependency on its newest release, h3 v2 and TypeScript 7 held ([b16379f](https://github.com/geolith/globe/commit/b16379f9365f7cae79eb123e24e838fa3cd04c25))
* **deps:** every dependency on its newest release, h3 v2 and TypeScript 7 held ([308029c](https://github.com/geolith/globe/commit/308029c6791db63907422df5e1759ff905a032cd))
* **deps:** one dependabot group per ecosystem ([8ef2d6b](https://github.com/geolith/globe/commit/8ef2d6bace9d7b2c4b6ec029b56ae0f5c635e758))
* **deps:** one dependabot group per ecosystem ([fc1ca95](https://github.com/geolith/globe/commit/fc1ca95a2f2b97a009d2ad72200f5a596c2f71eb))

## [0.3.17](https://github.com/geolith/globe/compare/v0.3.16...v0.3.17) (2026-12-12)


### Miscellaneous

* **agents:** sync the house block to v=0caffa63 ([3385bee](https://github.com/geolith/globe/commit/3385beec1c0ee4037694c455a6feae4e02cccc46))
* **agents:** the house asks for a blast radius before the change ([ecd7640](https://github.com/geolith/globe/commit/ecd76408e8cab92a39fc83155f247e3ce5c75523))
* **agents:** the house asks for a blast radius before the change ([c7caeb9](https://github.com/geolith/globe/commit/c7caeb901ebfe2f57ce38c655ec86442d54eaecc))

## [0.3.16](https://github.com/geolith/globe/compare/v0.3.15...v0.3.16) (2026-12-10)


### Miscellaneous

* **deps:** take the newest released dependencies ([9d41b85](https://github.com/geolith/globe/commit/9d41b857e605b525fe2d73f6ba03bbf632f83dfe))
* **deps:** take the newest released dependencies ([8191896](https://github.com/geolith/globe/commit/8191896bab41fe1f8f076dbedb6809b6c5c55e6b))
* **deps:** vite-plus 1.10.0 with the core it requires ([43e7c77](https://github.com/geolith/globe/commit/43e7c775492a9057d89730a91650f90463b20a5d))

## [0.3.15](https://github.com/geolith/globe/compare/v0.3.14...v0.3.15) (2026-12-09)


### Features

* **shell:** a High / Low readout, and a value chip at a desktop pointer ([c59a9c2](https://github.com/geolith/globe/commit/c59a9c2d97dcb8b5e55312098731ef02c26cc18a))
* **shell:** a High / Low readout, and a value chip at a desktop pointer ([1875b8b](https://github.com/geolith/globe/commit/1875b8b2e620df2b71c83436261f196258342d5d))

## [0.3.14](https://github.com/geolith/globe/compare/v0.3.13...v0.3.14) (2026-12-09)


### Bug Fixes

* **shell:** the phone sheet keeps its choices with an area open ([19f5a95](https://github.com/geolith/globe/commit/19f5a958551a9d881a22bb257c30bc73217aca7a))
* **shell:** the phone sheet keeps its choices with an area open ([33432a7](https://github.com/geolith/globe/commit/33432a72585982ca59f1ec1bcf6bdfda3364df62))

## [0.3.13](https://github.com/geolith/globe/compare/v0.3.12...v0.3.13) (2026-12-09)


### Bug Fixes

* **workbench:** one tab style for every choice of a few ([7b5eed7](https://github.com/geolith/globe/commit/7b5eed7ed81b9be469a19d65b2d6fa386ff48ea2))
* **workbench:** one tab style for every choice of a few ([f08e959](https://github.com/geolith/globe/commit/f08e959efa97d526add997190fd27c0b86928ea5))

## [0.3.12](https://github.com/geolith/globe/compare/v0.3.11...v0.3.12) (2026-12-09)


### Bug Fixes

* **shell:** a day step never reloads the map's style ([f3fd807](https://github.com/geolith/globe/commit/f3fd807cc35eee8b712bcceaff532a2cafdd2fa8))
* **shell:** a day step never reloads the map's style ([bc9b770](https://github.com/geolith/globe/commit/bc9b77004e57ee49a9b665fe6ebd6508a5f78348))
* **shell:** the country chip is a combobox; the grip is 44 px ([5373cbf](https://github.com/geolith/globe/commit/5373cbf68e09eb4ce0cd426fe6530417a442c528))
* **shell:** the country chip is a combobox; the grip is 44 px ([4a71865](https://github.com/geolith/globe/commit/4a71865d3fcda6d441ffa5bbc127678e48226318))
* the public facts guard joins its email needle instead of spelling it ([cf14ebf](https://github.com/geolith/globe/commit/cf14ebf10c4669788e9eeb5f10030018902d0a7c))
* the public facts guard joins its email needle instead of spelling it ([262db44](https://github.com/geolith/globe/commit/262db44d6eaaabac0ed83fcf4cfbc68c2aeb4def))

## [0.3.11](https://github.com/geolith/globe/compare/v0.3.10...v0.3.11) (2026-12-09)


### Bug Fixes

* **deps:** @geoql/v-maplibre ^4.3.1 as the peer and dev range ([b99868a](https://github.com/geolith/globe/commit/b99868a947f5b5b6809cedcec0762e1f0ecf028e))
* **shell:** 0.3.11 — v-maplibre 4.3.1, phone sheet inset, play renders, district rebind ([a874e3c](https://github.com/geolith/globe/commit/a874e3cb8da778bfe98e680de414f0a087fdfbfa))
* **shell:** a field switch never shows the old layer under the new name ([215c4ef](https://github.com/geolith/globe/commit/215c4ef02f62ea79b560f9838947eb04952bbbed))
* **shell:** the globe stays above an open phone sheet ([f584765](https://github.com/geolith/globe/commit/f584765a104e036a87427e809e37ce607f64dd81))
* **shell:** undo the district bindings before a new style binds them again ([27d4aeb](https://github.com/geolith/globe/commit/27d4aeb1b2d0069e9f20811a8dcaa0beb9816032))


### Performance Improvements

* **shell:** playing re-renders the shell per day, not per frame ([181d7b4](https://github.com/geolith/globe/commit/181d7b4f09da3df4d4ce3203552d0a05400b7d36))

## [0.3.10](https://github.com/geolith/globe/compare/v0.3.9...v0.3.10) (2026-12-08)


### Bug Fixes

* **deps:** require @geoql/v-maplibre 4.2.1 (security fix) as the peer floor ([3e1e1a3](https://github.com/geolith/globe/commit/3e1e1a3477e7375a447fc63c2306c209c00247cd))
* **shell:** one phone control row and a 64 px sheet header for every host ([dcba525](https://github.com/geolith/globe/commit/dcba5251aa13ba21d50c46e5ebbde0bd888e68e6))
* v-maplibre 4.2.1 (security) as the peer floor; one phone control row and sheet header ([e0676d0](https://github.com/geolith/globe/commit/e0676d07fe0ac3716e3a62b44b9b902cbc4f5210))

## [0.3.9](https://github.com/geolith/globe/compare/v0.3.8...v0.3.9) (2026-12-08)


### Bug Fixes

* **shell:** a chosen area fits above the phone sheet ([0c16684](https://github.com/geolith/globe/commit/0c166842406f832adaafd0be98d8f84450d35a99))
* **shell:** a chosen area fits above the phone sheet ([2225477](https://github.com/geolith/globe/commit/2225477d1e5a8a79446e31c5113d466f11f74498))

## [0.3.8](https://github.com/geolith/globe/compare/v0.3.7...v0.3.8) (2026-12-08)


### Bug Fixes

* **shell:** search above the panel, phone topics on the bar, area card above the controls ([b1f05a1](https://github.com/geolith/globe/commit/b1f05a18a1982126323e1e7ed6a27e283abedff2))
* **shell:** search above the panel, phone topics on the bar, area card above the controls ([6e09253](https://github.com/geolith/globe/commit/6e092536befb33c67151203e012f0253f281134e))

## [0.3.7](https://github.com/geolith/globe/compare/v0.3.6...v0.3.7) (2026-12-08)


### Bug Fixes

* **shell:** one-line map credit, a centred peek row, the five oceans in English ([0d88ec0](https://github.com/geolith/globe/commit/0d88ec03960e1e52bc57d5fd98da0cbe04dd63ea))
* **shell:** one-line map credit, a centred peek row, the five oceans in English ([b0a839a](https://github.com/geolith/globe/commit/b0a839a0249ebfa4df0ecc1281af4f75d96c79e8))

## [0.3.6](https://github.com/geolith/globe/compare/v0.3.5...v0.3.6) (2026-12-07)


### Bug Fixes

* the map credit is open on load and collapses after 5 s or on a map interaction ([408dd76](https://github.com/geolith/globe/commit/408dd76581a037e75790df788b6f49f50800d622))
* the map credit is open on load and collapses after 5 s or on a map interaction ([85f9672](https://github.com/geolith/globe/commit/85f96722d1b2cf5a9c4207d3e0e1f9abaab7534a))

## [0.3.5](https://github.com/geolith/globe/compare/v0.3.4...v0.3.5) (2026-12-07)


### Bug Fixes

* closing the map credit never moves the zoom and scale controls ([df90029](https://github.com/geolith/globe/commit/df90029f189204a6d1e81cd5de24efd46c21a5d3))
* closing the map credit never moves the zoom and scale controls ([4c2ee77](https://github.com/geolith/globe/commit/4c2ee776a3754e4106267fce46453584fd0781c6))

## [0.3.4](https://github.com/geolith/globe/compare/v0.3.3...v0.3.4) (2026-12-07)


### Bug Fixes

* the map credit starts closed (one tap opens it) ([f6f5964](https://github.com/geolith/globe/commit/f6f59642730a4c0120a1424d829083e359830481))
* the map credit starts closed (one tap opens it) ([82d4f46](https://github.com/geolith/globe/commit/82d4f4608c6f64e1d8405d019b45e38892950d48))

## [0.3.3](https://github.com/geolith/globe/compare/v0.3.2...v0.3.3) (2026-12-07)


### Bug Fixes

* day-first dates, peek-row play, chosen district above the sheet, themed time thumb ([256a3d8](https://github.com/geolith/globe/commit/256a3d807f3536aae916352ac485abcd62ccb44a))
* day-first dates, peek-row play, chosen district above the sheet, themed time thumb ([576735a](https://github.com/geolith/globe/commit/576735a6b48c62d77d38116c08954b2ec6ec5355))

## [0.3.2](https://github.com/geolith/globe/compare/v0.3.1...v0.3.2) (2026-12-07)


### Bug Fixes

* light rain reads as rain over the sea, not as water ([15c0a49](https://github.com/geolith/globe/commit/15c0a4921870e989d41d49e8c04adf9cfb730be4))
* light rain reads as rain over the sea, not as water ([3eaae79](https://github.com/geolith/globe/commit/3eaae7983a5d27befb0aff7c36b87fc4b6ed7b68))

## [0.3.1](https://github.com/geolith/globe/compare/v0.3.0...v0.3.1) (2026-12-07)


### Bug Fixes

* the map names its sources on the map (compact credit) ([9c1e7c9](https://github.com/geolith/globe/commit/9c1e7c90bed6a336958360aa13d217b477c85dfc))
* the map names its sources on the map (compact credit) ([01a253f](https://github.com/geolith/globe/commit/01a253f26c9ebde4545e0fdf02812ee326464e5f))

## [0.3.0](https://github.com/geolith/globe/compare/v0.2.17...v0.3.0) (2026-12-07)


### ⚠ BREAKING CHANGES

* GlobePanel, GlobeTimeSlider, GlobeTimeSliderProps, WorkbenchLayerList, applyOpacity, applyVisibility and canSetOpacity are removed; use VMapPanel, VControlTime, useLayerControl with slotAdapter. Peer @geoql/v-maplibre ^4.1.0.

### Features

* build on @geoql/v-maplibre 4.1.0 (VMapPanel, VControlTime, layer adapters) ([5c2e0d5](https://github.com/geolith/globe/commit/5c2e0d5837626522899dafa9f7e1ef4619a1d124))

## [0.2.17](https://github.com/geolith/globe/compare/v0.2.16...v0.2.17) (2026-12-07)


### Bug Fixes

* the phone sheet shows an open area alone, and particles keep their trails ([cddd8ae](https://github.com/geolith/globe/commit/cddd8ae23b0385bd8430f4bc7020d8387a9b3bc6))
* wind particles keep their trails on an opacity change ([d3d39ba](https://github.com/geolith/globe/commit/d3d39ba7b15464bcd4c6c23d842393c90782d84c))

## [0.2.16](https://github.com/geolith/globe/compare/v0.2.15...v0.2.16) (2026-12-07)


### Bug Fixes

* the globe holds still on a known country, so a tap lands on it ([3bee6d7](https://github.com/geolith/globe/commit/3bee6d7c5588bd4d5526de5610287b2b9ab20324))
* the globe holds still on a known country, so a tap lands on it ([782b1fc](https://github.com/geolith/globe/commit/782b1fc5d49f4088d8a07a370c94572c8cd1c5e3))

## [0.2.15](https://github.com/geolith/globe/compare/v0.2.14...v0.2.15) (2026-12-07)


### Features

* map workbench parts (layer list, gallery, point panel, basemap card, stacking, view address, opacity bridge) ([7674c6e](https://github.com/geolith/globe/commit/7674c6e414de638aa5a6b479b04eec2822d28d31))
* workbench layer list, gallery, point panel and basemap card ([3cfbddb](https://github.com/geolith/globe/commit/3cfbddbb7314cb53c234f34cbb8d57d4def283f9))
* workbench opacity scales a layer's own paint ([f82e4cc](https://github.com/geolith/globe/commit/f82e4cc50a6d95ad7ded662b1e0df00097dbab0e))
* workbench stacking rule, view address and opacity bridge ([fa84e79](https://github.com/geolith/globe/commit/fa84e79d98053cb8845242f56b2f1915c0305270))


### Bug Fixes

* a layer that is off shows no opacity, so the list stays short ([7323d8d](https://github.com/geolith/globe/commit/7323d8de99521762188b9818d8076832ad375e5a))
* the basemap card names its choice basemap, not the reserved style ([522566d](https://github.com/geolith/globe/commit/522566d619a70eb9317e2c6d7d389fdebaf81de9))

## [0.2.14](https://github.com/geolith/globe/compare/v0.2.13...v0.2.14) (2026-12-07)


### Bug Fixes

* nothing covers a map control; a far tap flies in to the place ([913dc8a](https://github.com/geolith/globe/commit/913dc8a3a30aa24fd7069a23dc3b23a55bbe5193))
* peers for the map library and reka-ui, nothing covers a map control, a far tap flies in ([b8c30e7](https://github.com/geolith/globe/commit/b8c30e7f033f70a8e67dcd9838b7554ba2ba8b38))
* the map library and reka-ui are peers, so a host never gets a second copy ([c0a6a34](https://github.com/geolith/globe/commit/c0a6a34ee79824ef1d275576d32a00d6c7895e75))

## [0.2.13](https://github.com/geolith/globe/compare/v0.2.12...v0.2.13) (2026-12-07)


### Features

* an immersive layout, the map is the page (prototype, not released) ([cdd62bc](https://github.com/geolith/globe/commit/cdd62bcfedf1db99b9e5dbbe9ef3975b383cf922))
* immersive layout fixes: detail in the full sheet, wide time bar, country zoom by width ([3ff8861](https://github.com/geolith/globe/commit/3ff8861cf83f786c8b7f3787e83f35862bc8b8e5))
* shell layer model (field, district, particles, outlines) and the map in the slot API ([b4083d9](https://github.com/geolith/globe/commit/b4083d9ccc2a66902c48e78338993b8503816707))
* the host's call to action, the address of the view, and an opening on the country ([34b6fbe](https://github.com/geolith/globe/commit/34b6fbe608d10afaa635f47643d8470dd10679d2))
* the map shell (GlobeShell), the page on @geoql/v-maplibre (VMap, VSky, library controls) ([383ba9b](https://github.com/geolith/globe/commit/383ba9be4804164f2d0250790bdbc682ab3d4721))
* the map shell on @geoql/v-maplibre (VMap globe, library controls), GlobePanel, layer model, view state ([28fcd57](https://github.com/geolith/globe/commit/28fcd5790833c8d51bef8ac0c52e76f28ce020ed))


### Bug Fixes

* a country is looked at as a globe (curve and sky in view), with a Postel-forgiving search ([8770bb4](https://github.com/geolith/globe/commit/8770bb4cc686d94a90b9cd691d44e2899cb5c06f))
* the shell loads under plain Node, keeps data-globe-status, exports the layer model ([dd17c5a](https://github.com/geolith/globe/commit/dd17c5a649e9a767cb901e59df5102b79ced5585))

## [0.2.12](https://github.com/geolith/globe/compare/v0.2.11...v0.2.12) (2026-12-06)


### Bug Fixes

* an opaque legend, and on a phone the map has nothing on it ([17b5b0e](https://github.com/geolith/globe/commit/17b5b0e9faa96607ed005fba9e102a56ebe8d674))
* an opaque legend, and on a phone the map has nothing on it ([ef4e0e8](https://github.com/geolith/globe/commit/ef4e0e8fc5ed596c0ba0a817659c47ca37cf7d81))

## [0.2.11](https://github.com/geolith/globe/compare/v0.2.10...v0.2.11) (2026-12-06)


### Bug Fixes

* wind strokes read on a light basemap ([90c4295](https://github.com/geolith/globe/commit/90c429525a28b7636a3a227e2f5f7ca578adfaef))
* wind strokes read on a light basemap ([18ea7e6](https://github.com/geolith/globe/commit/18ea7e668459c17f802c83bd139e2a96638e0b95))

## [0.2.10](https://github.com/geolith/globe/compare/v0.2.9...v0.2.10) (2026-12-05)


### Bug Fixes

* english place labels keep the style valid ([9533aac](https://github.com/geolith/globe/commit/9533aac4d0ef6294d5170c53588caa504ddfe014))
* english place labels keep the style valid ([90de245](https://github.com/geolith/globe/commit/90de24586c07c704bc0b84dd0c46e1819cecd4d0))

## [0.2.9](https://github.com/geolith/globe/compare/v0.2.8...v0.2.9) (2026-12-05)


### Bug Fixes

* place labels are English or absent on the globe ([026fbbb](https://github.com/geolith/globe/commit/026fbbbb4f58991946ba8681d5f2bc4d8cd0e775))
* place labels are English or absent on the globe ([07cb692](https://github.com/geolith/globe/commit/07cb6920a540da63292cdb6c5a3d811e20d16c78))

## [0.2.8](https://github.com/geolith/globe/compare/v0.2.7...v0.2.8) (2026-12-05)


### Bug Fixes

* the first day says where it starts, the credits have a place, models keep the date ([46fb63d](https://github.com/geolith/globe/commit/46fb63da196061b10ba09485e3a050c33aa0a4e9))
* the first day says where it starts, the credits have a place, models keep the date ([2251b75](https://github.com/geolith/globe/commit/2251b75542bf8e2901ec7e9c8d45fccef790c90c))

## [0.2.7](https://github.com/geolith/globe/compare/v0.2.6...v0.2.7) (2026-12-05)


### Bug Fixes

* wind strokes are fainter, shorter and fade faster ([344256b](https://github.com/geolith/globe/commit/344256b8312b0f6fd67500d30c009ab197bf9acd))
* wind strokes are fainter, shorter and fade faster ([eca0db0](https://github.com/geolith/globe/commit/eca0db05e99569b158908955d5fba30bd6ca1359))

## [0.2.6](https://github.com/geolith/globe/compare/v0.2.5...v0.2.6) (2026-12-05)


### Features

* one globe experience with a readable field, one thing at a time ([75c8f4d](https://github.com/geolith/globe/commit/75c8f4d1a081abd090d01a8f6993ef6b2ab67086))
* one globe experience with a readable field, one thing at a time ([4914dab](https://github.com/geolith/globe/commit/4914dab1594ce0c3c1b67816a241a2b0ec17283c))

## [0.2.5](https://github.com/geolith/globe/compare/v0.2.4...v0.2.5) (2026-12-05)


### Bug Fixes

* mount when the caller data becomes ready ([2faa305](https://github.com/geolith/globe/commit/2faa3057247c33c2f224938e10d245fe2c1e3030))

## [0.2.4](https://github.com/geolith/globe/compare/v0.2.3...v0.2.4) (2026-12-05)


### Bug Fixes

* the map mounts from a size watcher, and status is the map's own ([267e326](https://github.com/geolith/globe/commit/267e3265bfb74c7b5dbb80b60e660edd8f799ded))

## [0.2.3](https://github.com/geolith/globe/compare/v0.2.2...v0.2.3) (2026-12-05)


### Bug Fixes

* watch the host size in the composable, not only in the canvas ([f8d0bfb](https://github.com/geolith/globe/commit/f8d0bfb9ec44dda71b4890676c5fd1e59626aebf))

## [0.2.2](https://github.com/geolith/globe/compare/v0.2.1...v0.2.2) (2026-12-05)


### Bug Fixes

* mount the globe when the host gains a size ([b5c100b](https://github.com/geolith/globe/commit/b5c100b9c0ef0c0f2ef2e217aadc65ac99692aac))

## [0.2.1](https://github.com/geolith/globe/compare/v0.2.0...v0.2.1) (2026-12-05)


### Bug Fixes

* export the frame, density and district helpers ([22359b6](https://github.com/geolith/globe/commit/22359b6fa062372a29b8d9cb51c21a61cce85443))

## [0.2.0](https://github.com/geolith/globe/compare/v0.1.0...v0.2.0) (2026-12-05)


### Features

* the globe component, its state and its layers ([13acf02](https://github.com/geolith/globe/commit/13acf024b8851bd7ac4ef56f17b280f16a16117b))


### Bug Fixes

* one map per globe, the field as the weather layer draws it ([6eb8dd1](https://github.com/geolith/globe/commit/6eb8dd157ba4b5324dfcdb5d1cc135fa0fd04a35))


### Documentation

* **readme:** point the gate at CI, which runs for this repo ([c481f10](https://github.com/geolith/globe/commit/c481f10fbf62ac040d6952f234b88ca48f87db50))
* **readme:** point the gate at CI, which runs for this repo ([bb87763](https://github.com/geolith/globe/commit/bb8776303962bb8f60b15eed4c36075a376656f2))


### Miscellaneous

* release 0.2.0 ([5094584](https://github.com/geolith/globe/commit/5094584e34a72cdf90d8620d3e994e1bc6a0a693))
* release 0.2.0 ([d428db6](https://github.com/geolith/globe/commit/d428db691c1d7279dee8b1a8cd406a86ddf904b9))
* the repo's gates and PR templates ([3a6bbb7](https://github.com/geolith/globe/commit/3a6bbb7be614568ab74a2ce15536cb33a6bb5144))


### Code Refactoring

* components are SFCs, typechecked with vue-tsc ([dcdaaa4](https://github.com/geolith/globe/commit/dcdaaa46f160affdf2170a5e2abf9970d042eec9))
