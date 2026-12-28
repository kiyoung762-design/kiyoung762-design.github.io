/* ReiseYO — SVG-Illustrationskarten der Reiseziele (Pastell-Vektor · ohne Text · Pins/Labels als HTML-Overlay) */
(function () {
  'use strict';
  var A = {};

  A.osaka = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="oskSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0cc"/><stop offset=".55" stop-color="#fff1e4"/><stop offset="1" stop-color="#fffaf3"/></linearGradient>
<linearGradient id="oskSea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c3ece7"/><stop offset="1" stop-color="#8fd6d8"/></linearGradient>
<linearGradient id="oskT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb28a"/><stop offset="1" stop-color="#ff6a4d"/></linearGradient>
<linearGradient id="oskW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3f1ff"/><stop offset="1" stop-color="#b9d9f7"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#oskSky)"/>
<circle cx="336" cy="44" r="30" fill="#ffd98a" opacity=".7"/>
<circle cx="336" cy="44" r="18" fill="#fff1c2"/>
<g fill="#fff" opacity=".85"><ellipse cx="66" cy="38" rx="26" ry="9"/><ellipse cx="90" cy="32" rx="17" ry="8"/><ellipse cx="236" cy="28" rx="22" ry="8"/><ellipse cx="258" cy="24" rx="14" ry="6"/></g>
<path d="M0 128 Q80 112 160 124 T300 118 T400 128 L400 152 L0 152 Z" fill="#e6f1e3"/>
<path d="M0 134 Q80 122 160 132 T300 126 T400 134 L400 280 L0 280 Z" fill="#fdf4e6"/>
<!-- Burgpark Osaka -->
<path d="M276 146 Q320 128 372 140 L400 150 L400 186 L270 186 Z" fill="#d5ecc9"/>
<!-- Burg Osaka -->
<g>
<path d="M298 146 L356 146 L348 126 L306 126 Z" fill="#d9c8a6"/>
<path d="M296 128 Q326 112 356 128 L349 121 L303 121 Z" fill="#6fb97a"/>
<rect x="310" y="101" width="32" height="18" fill="#fffaf1"/>
<path d="M304 104 Q326 88 348 104 L341 97 L311 97 Z" fill="#63ab6f"/>
<rect x="317" y="82" width="18" height="15" fill="#fffaf1"/>
<path d="M312 85 Q326 69 340 85 L334 78 L318 78 Z" fill="#569c63"/>
<circle cx="326" cy="68" r="3" fill="#ffcf5c"/>
<circle cx="318" cy="72" r="2" fill="#ffcf5c"/><circle cx="334" cy="72" r="2" fill="#ffcf5c"/>
<rect x="314" y="107" width="4" height="6" fill="#9bb4c7"/><rect x="324" y="107" width="4" height="6" fill="#9bb4c7"/><rect x="334" y="107" width="4" height="6" fill="#9bb4c7"/>
<rect x="320" y="86" width="4" height="5" fill="#9bb4c7"/><rect x="328" y="86" width="4" height="5" fill="#9bb4c7"/>
<rect x="322" y="134" width="8" height="12" rx="2" fill="#b99c72"/>
</g>
<!-- Umeda Sky Building -->
<g>
<rect x="144" y="62" width="14" height="58" rx="2" fill="url(#oskW)"/>
<rect x="163" y="62" width="14" height="58" rx="2" fill="url(#oskW)"/>
<ellipse cx="160.5" cy="60" rx="21" ry="9" fill="#d3e8fc" stroke="#fff" stroke-width="2"/>
<ellipse cx="160.5" cy="58" rx="11" ry="4" fill="#fff" opacity=".8"/>
<g stroke="#fff" stroke-width="1" opacity=".7"><path d="M147 72h8M147 82h8M147 92h8M147 102h8M166 72h8M166 82h8M166 92h8M166 102h8"/></g>
</g>
<!-- Universal Studios Japan: Riesenrad + Globus -->
<g>
<circle cx="46" cy="58" r="23" fill="#fff6ec" stroke="#ffb27d" stroke-width="2.5"/>
<g stroke="#ffc79c" stroke-width="1.6"><path d="M46 35v46M23 58h46M30 42l32 32M62 42L30 74"/></g>
<g fill="#ff8f72"><circle cx="46" cy="35" r="3.2"/><circle cx="46" cy="81" r="3.2"/><circle cx="23" cy="58" r="3.2"/><circle cx="69" cy="58" r="3.2"/><circle cx="30" cy="42" r="3"/><circle cx="62" cy="74" r="3"/><circle cx="62" cy="42" r="3" fill="#ffd166"/><circle cx="30" cy="74" r="3" fill="#8fd0f5"/></g>
<path d="M38 82 L44 100 L48 100 L48 82 Z" fill="#d9a37a"/><path d="M54 82 L48 100 L44 100 L44 82 Z" fill="#d9a37a"/>
<circle cx="78" cy="94" r="10" fill="#bfe4f7" stroke="#fff" stroke-width="2"/>
<path d="M78 84 Q70 94 78 104 M78 84 Q86 94 78 104 M69 94h18" stroke="#7fb8dc" stroke-width="1.3" fill="none"/>
</g>
<!-- Dotonbori-Kanal -->
<path d="M136 166 C190 152 250 172 400 150 L400 180 C300 196 220 178 140 188 Z" fill="url(#oskSea)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6" fill="none"><path d="M170 172 q9 -4 18 0 t18 0"/><path d="M246 174 q9 -4 18 0 t18 0"/><path d="M316 164 q9 -4 18 0 t18 0"/></g>
<!-- Dotonbori-Schild (Glico-Läufer) -->
<g>
<rect x="196" y="132" width="42" height="26" rx="5" fill="#ff6a4d" stroke="#fff" stroke-width="2"/>
<circle cx="210" cy="141" r="4.2" fill="#fff"/><path d="M210 146 l7 6 l-3 1 l-5 -5 l-5 5 l-3 -1 z" fill="#fff"/>
<rect x="222" y="137" width="11" height="4" rx="1.5" fill="#fff" opacity=".85"/><rect x="222" y="146" width="11" height="4" rx="1.5" fill="#fff" opacity=".85"/>
<path d="M198 158 L236 158 L230 166 L204 166 Z" fill="#ffd166"/>
<ellipse cx="286" cy="170" rx="16" ry="5" fill="#fff" opacity=".9"/><rect x="284" y="160" width="4" height="10" fill="#e86a52"/><path d="M288 160 l10 -4 v5 z" fill="#fff"/>
</g>
<!-- Kuromon-Marktstand -->
<g>
<rect x="228" y="188" width="44" height="20" rx="3" fill="#fff7ec" stroke="#ffc98a" stroke-width="1.5"/>
<path d="M226 188 L272 188 L266 178 L232 178 Z" fill="#ffb27d"/>
<rect x="234" y="192" width="9" height="8" rx="1.5" fill="#ff8f72"/><rect x="247" y="192" width="9" height="8" rx="1.5" fill="#ffd166"/><rect x="260" y="192" width="9" height="8" rx="1.5" fill="#8fd0b0"/>
</g>
<!-- Shinsekai Tsutenkaku -->
<g>
<path d="M117 206 L131 206 L127 144 L121 144 Z" fill="url(#oskT)"/>
<g stroke="#fff" stroke-width="1.4" opacity=".75"><path d="M118 196h12M119 184h10M120 172h9M121 160h7M122 150h5"/></g>
<circle cx="124" cy="142" r="5" fill="#fff7ec" stroke="#ff6a4d" stroke-width="2"/>
<path d="M124 137 L124 121" stroke="#ff6a4d" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="124" cy="119" r="2.2" fill="#ffd166"/>
<rect x="117" y="200" width="14" height="5" rx="1.5" fill="#e85b42"/>
<!-- Umgebende Gebäude -->
<rect x="96" y="188" width="14" height="18" rx="2" fill="#ffe3d0"/><rect x="138" y="192" width="16" height="14" rx="2" fill="#e0f0fa"/>
</g>
<!-- Baum -->
<g><circle cx="284" cy="152" r="9" fill="#9ed49a"/><circle cx="298" cy="156" r="7" fill="#88c78a"/><circle cx="360" cy="162" r="8" fill="#9ed49a"/><circle cx="386" cy="144" r="6" fill="#88c78a"/><rect x="282" y="160" width="3" height="8" fill="#b48d6a"/></g>
</svg>`;

  A.tokyo = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="tkySky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6ecff"/><stop offset=".6" stop-color="#f1f9ff"/><stop offset="1" stop-color="#fff7ee"/></linearGradient>
<linearGradient id="tkySea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c6ebfb"/><stop offset="1" stop-color="#8fd2ef"/></linearGradient>
<linearGradient id="tkyT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3fb"/><stop offset="1" stop-color="#4fa9e8"/></linearGradient>
<linearGradient id="tkyR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9d7a"/><stop offset="1" stop-color="#ff6a4d"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#tkySky)"/>
<circle cx="52" cy="40" r="24" fill="#ffe08c" opacity=".8"/><circle cx="52" cy="40" r="14" fill="#fff3c8"/>
<g fill="#fff" opacity=".9"><ellipse cx="140" cy="30" rx="24" ry="8"/><ellipse cx="162" cy="26" rx="15" ry="7"/><ellipse cx="260" cy="40" rx="20" ry="7"/><ellipse cx="360" cy="32" rx="18" ry="6"/></g>
<path d="M0 142 Q60 124 130 138 T260 130 T400 140 L400 158 L0 158 Z" fill="#e3f0e2"/>
<path d="M0 146 Q60 134 130 144 T260 138 T400 146 L400 280 L0 280 Z" fill="#fdf6ea"/>
<!-- Bucht von Tokio -->
<path d="M214 250 C260 228 320 232 400 196 L400 280 L180 280 Z" fill="url(#tkySea)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6" fill="none"><path d="M256 252 q9 -4 18 0 t18 0"/><path d="M322 236 q9 -4 18 0 t18 0"/></g>
<!-- Skytree -->
<g>
<path d="M305 168 L323 168 L317 44 L311 44 Z" fill="url(#tkyT)"/>
<path d="M311 44 L308 168 M317 44 L320 168" stroke="#fff" stroke-width="1.2" opacity=".6"/>
<g stroke="#fff" stroke-width="1.2" opacity=".65"><path d="M307 154h14M308 136h12M309 118h10M310 100h8M311 82h6M312 64h4"/></g>
<rect x="303" y="92" width="22" height="8" rx="3" fill="#fff" opacity=".92"/>
<rect x="301" y="118" width="26" height="9" rx="3" fill="#eaf6ff" stroke="#8fcff5" stroke-width="1.4"/>
<path d="M314 44 L314 26" stroke="#79c2ee" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="314" cy="24" r="2.4" fill="#ff8f72"/>
<path d="M300 168 L328 168 L334 178 L294 178 Z" fill="#d7e9f7"/>
</g>
<!-- Senso-ji: Tempel und fünfstöckige Pagode -->
<g>
<path d="M236 122 Q262 104 288 122 L282 114 L242 114 Z" fill="#6aa7a0"/>
<rect x="244" y="122" width="36" height="22" fill="#ff8f72"/>
<rect x="250" y="126" width="8" height="18" fill="#fff2e6"/><rect x="266" y="126" width="8" height="18" fill="#fff2e6"/>
<path d="M238 144 L286 144 L280 152 L244 152 Z" fill="#5b938d"/>
<rect x="257" y="130" width="10" height="14" rx="4" fill="#ff5a3c"/><rect x="259" y="133" width="6" height="8" rx="2" fill="#ffd166"/>
<!-- Fünfstöckige Pagode -->
<g>
<rect x="292" y="108" width="16" height="10" fill="#ff8f72"/><path d="M288 108 L312 108 L308 100 L292 100 Z" fill="#6aa7a0"/>
<rect x="291" y="118" width="14" height="10" fill="#ff8f72"/><path d="M287 118 L309 118 L305 110 L291 110 Z" fill="#6aa7a0"/>
<rect x="291" y="128" width="14" height="10" fill="#ff8f72"/><path d="M287 128 L309 128 L305 120 L291 120 Z" fill="#6aa7a0"/>
<rect x="292" y="138" width="12" height="16" fill="#ff8f72"/><path d="M288 138 L308 138 L304 130 L292 130 Z" fill="#6aa7a0"/>
<path d="M298 100 L298 88" stroke="#ffd166" stroke-width="2"/>
</g>
</g>
<!-- Tokyo Tower -->
<g>
<path d="M182 88 L172 192 L164 192 L177 88 Z" fill="url(#tkyR)"/>
<path d="M182 88 L192 192 L200 192 L187 88 Z" fill="url(#tkyR)"/>
<g stroke="#fff" stroke-width="1.2" opacity=".6"><path d="M175 168h14M174 148h16M176 128h12M178 108h8"/></g>
<rect x="174" y="136" width="16" height="8" rx="2" fill="#fff7ec"/>
<path d="M182 88 L182 62" stroke="#ff6a4d" stroke-width="2.6" stroke-linecap="round"/>
<circle cx="182" cy="60" r="2.4" fill="#ffd166"/>
<path d="M164 192 L172 192 L168 204 L160 204 Z M200 192 L192 192 L196 204 L204 204 Z" fill="#e85b42"/>
</g>
<!-- Meiji-Schrein: Wald + Torii -->
<g>
<circle cx="102" cy="166" r="20" fill="#a9dba4"/><circle cx="124" cy="158" r="18" fill="#95cf95"/><circle cx="140" cy="172" r="14" fill="#86c389"/>
<path d="M102 176 L120 176 L120 196 L102 196 Z" fill="#bfe8bf" opacity=".5"/>
<rect x="100" y="176" width="4" height="22" fill="#ff6a4d"/><rect x="118" y="176" width="4" height="22" fill="#ff6a4d"/>
<path d="M96 174 L126 174 L123 180 L99 180 Z" fill="#ff6a4d"/><path d="M98 168 L124 168 L124 173 L98 173 Z" fill="#ff7c5f"/>
</g>
<!-- Shibuya Crossing -->
<g>
<rect x="28" y="188" width="20" height="34" rx="3" fill="#d9e9f7"/><rect x="52" y="178" width="16" height="44" rx="3" fill="#ffd9c9"/>
<rect x="72" y="196" width="18" height="28" rx="3" fill="#e2f0e2"/>
<rect x="56" y="182" width="8" height="8" rx="1.5" fill="#ff8f72"/><rect x="34" y="194" width="10" height="8" rx="1.5" fill="#8fc8ee"/>
<path d="M20 224 L104 224 L112 250 L14 250 Z" fill="#b9c6d3"/>
<g stroke="#fff" stroke-width="3" opacity=".9"><path d="M42 224 L34 250M60 224 L56 250M78 224 L82 250M96 224 L106 250"/><path d="M30 236h72"/></g>
</g>
<!-- Tokyo-Disneyland-Schloss -->
<g>
<path d="M336 196 L358 196 L358 176 L336 176 Z" fill="#fff1f4" stroke="#f5c6d3" stroke-width="1.4"/>
<rect x="342" y="158" width="10" height="20" fill="#fff7f9" stroke="#f5c6d3" stroke-width="1.2"/>
<path d="M340 158 L347 140 L354 158 Z" fill="#8ec5f7"/>
<path d="M330 176 L337 176 L337 162 L330 162 Z" fill="#fff1f4" stroke="#f5c6d3" stroke-width="1"/>
<path d="M328 162 L333.5 148 L339 162 Z" fill="#ff9fb8"/>
<path d="M357 176 L364 176 L364 162 L357 162 Z" fill="#fff1f4" stroke="#f5c6d3" stroke-width="1"/>
<path d="M355 162 L360.5 148 L366 162 Z" fill="#ff9fb8"/>
<path d="M343 196 L343 184 Q347 178 351 184 L351 196 Z" fill="#c9a0f5"/>
<g fill="#ffd166"><circle cx="326" cy="132" r="2"/><circle cx="372" cy="138" r="2"/><circle cx="348" cy="124" r="2.2"/><circle cx="384" cy="116" r="1.8"/></g>
</g>
<!-- Riesenrad -->
<circle cx="300" cy="214" r="17" fill="none" stroke="#ffb27d" stroke-width="2.2"/>
<g stroke="#ffc79c" stroke-width="1.3"><path d="M300 197v34M283 214h34M288 202l24 24M312 202l-24 24"/></g>
<g fill="#8fd0f5"><circle cx="300" cy="197" r="2.6"/><circle cx="300" cy="231" r="2.6"/><circle cx="283" cy="214" r="2.6"/><circle cx="317" cy="214" r="2.6"/></g>
</svg>`;

  A.fukuoka = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="fkuSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6f0ff"/><stop offset=".6" stop-color="#f0fbff"/><stop offset="1" stop-color="#fffaf0"/></linearGradient>
<linearGradient id="fkuSea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c6ecf9"/><stop offset="1" stop-color="#86d0ee"/></linearGradient>
<linearGradient id="fkuT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe6f8"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#fkuSky)"/>
<circle cx="344" cy="42" r="24" fill="#ffe08c" opacity=".8"/><circle cx="344" cy="42" r="14" fill="#fff3c8"/>
<g fill="#fff" opacity=".9"><ellipse cx="90" cy="34" rx="24" ry="8"/><ellipse cx="114" cy="29" rx="15" ry="7"/><ellipse cx="252" cy="30" rx="20" ry="7"/></g>
<!-- Meer + Strand -->
<path d="M0 168 C50 160 90 170 120 190 C150 210 150 246 120 280 L0 280 Z" fill="url(#fkuSea)"/>
<path d="M0 168 C46 162 84 172 108 188 C86 200 44 196 0 202 Z" fill="#ffe8c4"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6" fill="none"><path d="M18 232 q9 -4 18 0 t18 0"/><path d="M46 256 q9 -4 18 0 t18 0"/><path d="M14 268 q9 -4 18 0 t18 0"/></g>
<!-- Land -->
<path d="M100 152 C170 130 260 138 400 132 L400 280 L112 280 C144 240 146 198 100 152 Z" fill="#fdf5e8"/>
<!-- Fukuoka Tower -->
<g>
<path d="M36 196 L54 196 L49 58 L41 58 Z" fill="url(#fkuT)" stroke="#a9cfe9" stroke-width="1.6"/>
<path d="M45 60 L45 196" stroke="#8fc6ea" stroke-width="4" opacity=".55"/>
<rect x="35" y="92" width="20" height="8" rx="3" fill="#eaf6ff" stroke="#8fcff5" stroke-width="1.4"/>
<rect x="37" y="150" width="16" height="7" rx="2" fill="#eaf6ff" stroke="#8fcff5" stroke-width="1.2"/>
<path d="M45 58 L45 40" stroke="#8fc6ea" stroke-width="2" stroke-linecap="round"/>
<path d="M28 196 L62 196 L70 206 L20 206 Z" fill="#e3eef7"/>
<path d="M34 172 L22 196 L30 196 L40 176 Z M56 172 L68 196 L60 196 L50 176 Z" fill="#d6e6f3" opacity=".8"/>
</g>
<!-- Ohori-Park -->
<g>
<ellipse cx="126" cy="102" rx="46" ry="24" fill="#d3edcc"/>
<ellipse cx="126" cy="104" rx="34" ry="16" fill="#a9def2"/>
<path d="M94 104 Q126 118 158 104" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>
<ellipse cx="134" cy="100" rx="11" ry="5" fill="#9ed49a"/>
<path d="M128 96 l6 -6 l6 6 z" fill="#ff8f72"/><rect x="131" y="94" width="6" height="5" fill="#fff3e6"/>
<path d="M104 106 Q126 92 148 106" stroke="#fff" stroke-width="2.4" fill="none"/>
<g><circle cx="86" cy="84" r="7" fill="#8fcb8c"/><circle cx="166" cy="88" r="6" fill="#8fcb8c"/><circle cx="170" cy="112" r="5" fill="#9ed49a"/></g>
</g>
<!-- Nakasu-Fluss + Yatai -->
<path d="M150 152 C200 142 250 150 310 140 L310 160 C250 170 200 162 150 172 Z" fill="url(#fkuSea)"/>
<g stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".6" fill="none"><path d="M176 160 q7 -3 14 0 t14 0"/><path d="M236 156 q7 -3 14 0 t14 0"/></g>
<g>
<rect x="182" y="136" width="40" height="16" rx="3" fill="#fff3e2" stroke="#e3a25a" stroke-width="1.4"/>
<path d="M179 136 L225 136 L220 126 L184 126 Z" fill="#ff9a6b"/>
<rect x="187" y="139" width="7" height="6" rx="1.5" fill="#ff6a4d"/><rect x="198" y="139" width="7" height="6" rx="1.5" fill="#ffd166"/><rect x="209" y="139" width="7" height="6" rx="1.5" fill="#ff6a4d"/>
<circle cx="180" cy="130" r="3" fill="#ff5a3c"/><circle cx="225" cy="130" r="3" fill="#ff5a3c"/>
<path d="M196 152 h14 l-2 4 h-10 z" fill="#e88f5a"/>
</g>
<!-- Canal City Hakata -->
<g>
<rect x="222" y="160" width="40" height="38" rx="5" fill="#fff6ea" stroke="#f0b97f" stroke-width="1.6"/>
<path d="M222 168 Q242 154 262 168 L262 160 Q242 148 222 160 Z" fill="#8fd0d8"/>
<rect x="228" y="172" width="8" height="10" rx="1.5" fill="#8fc8ee"/><rect x="238" y="172" width="8" height="10" rx="1.5" fill="#ffb27d"/><rect x="248" y="172" width="8" height="10" rx="1.5" fill="#8fd0b0"/>
<rect x="230" y="188" width="24" height="6" rx="3" fill="#bfe6f2"/>
</g>
<!-- Bahnhof Hakata -->
<g>
<rect x="270" y="104" width="42" height="36" rx="3" fill="#f2d7c4" stroke="#d9b39c" stroke-width="1.5"/>
<path d="M268 108 Q291 90 314 108 L310 100 Q291 86 272 100 Z" fill="#c98f76"/>
<g fill="#fff7ec"><rect x="276" y="112" width="6" height="8"/><rect x="286" y="112" width="6" height="8"/><rect x="296" y="112" width="6" height="8"/></g>
<rect x="284" y="126" width="14" height="14" rx="2" fill="#b98d77"/>
<rect x="262" y="140" width="58" height="5" rx="2.5" fill="#e3d3c4"/>
</g>
<!-- Dazaifu Tenmangu: Torii + Pflaumenblüten -->
<g>
<circle cx="330" cy="196" r="20" fill="#f9d9e2"/><circle cx="366" cy="188" r="22" fill="#f6cdd9"/><circle cx="350" cy="212" r="17" fill="#f3c2d1"/>
<g fill="#ffe3ea"><circle cx="322" cy="188" r="2.6"/><circle cx="336" cy="200" r="2.6"/><circle cx="360" cy="180" r="2.6"/><circle cx="372" cy="196" r="2.6"/><circle cx="350" cy="206" r="2.6"/></g>
<rect x="332" y="198" width="5" height="28" fill="#ff6a4d"/><rect x="356" y="198" width="5" height="28" fill="#ff6a4d"/>
<path d="M326 196 L366 196 L362 203 L330 203 Z" fill="#ff6a4d"/>
<path d="M328 188 L364 188 L364 194 L328 194 Z" fill="#ff7c5f"/>
<rect x="342" y="206" width="10" height="20" fill="#fff3e2" stroke="#e3a25a" stroke-width="1.2"/>
</g>
</svg>`;

  A.danang = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="dngSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfeeff"/><stop offset=".55" stop-color="#eefaff"/><stop offset="1" stop-color="#fff6e6"/></linearGradient>
<linearGradient id="dngSea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8ecf4"/><stop offset="1" stop-color="#6fd2e4"/></linearGradient>
<linearGradient id="dngSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0cf"/><stop offset="1" stop-color="#ffe0a8"/></linearGradient>
<linearGradient id="dngRiver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9e4f2"/><stop offset="1" stop-color="#7fd2e8"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#dngSky)"/>
<circle cx="54" cy="40" r="26" fill="#ffe08c" opacity=".85"/><circle cx="54" cy="40" r="15" fill="#fff3c8"/>
<g fill="#fff" opacity=".9"><ellipse cx="150" cy="30" rx="24" ry="8"/><ellipse cx="174" cy="26" rx="15" ry="7"/><ellipse cx="300" cy="46" rx="22" ry="7"/></g>
<!-- Meer -->
<path d="M240 76 C300 70 350 78 400 72 L400 280 L270 280 C290 230 280 160 240 76 Z" fill="url(#dngSea)"/>
<g stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".65" fill="none"><path d="M282 130 q10 -5 20 0 t20 0"/><path d="M322 170 q10 -5 20 0 t20 0"/><path d="M286 214 q10 -5 20 0 t20 0"/><path d="M336 246 q10 -5 20 0 t20 0"/><path d="M296 84 q10 -5 20 0 t20 0"/></g>
<!-- Strand -->
<path d="M236 80 C268 84 280 110 272 150 C264 190 250 230 228 280 L180 280 L196 150 C204 112 212 92 236 80 Z" fill="url(#dngSand)"/>
<!-- Land -->
<path d="M0 148 C60 128 140 136 210 130 L214 280 L0 280 Z" fill="#fdf6ea"/>
<!-- Han-Fluss -->
<path d="M202 70 C214 110 206 150 214 190 C220 224 232 252 246 280 L288 280 C268 246 256 214 252 180 C246 140 252 106 244 70 Z" fill="url(#dngRiver)"/>
<g stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".6" fill="none"><path d="M224 108 q6 -3 12 0 t12 0"/><path d="M226 190 q6 -3 12 0 t12 0"/><path d="M236 240 q6 -3 12 0 t12 0"/></g>
<!-- Drachenbrücke -->
<g>
<path d="M172 156 C190 126 242 122 264 156" stroke="#ffc53d" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M172 156 C190 126 242 122 264 156" stroke="#ffe08a" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>
<circle cx="172" cy="154" r="8" fill="#ffb703"/><path d="M164 150 l-8 -4 l2 7 l-7 2 l8 5 z" fill="#ffb703"/>
<circle cx="170" cy="151" r="1.6" fill="#5a3a00"/>
<path d="M176 166 C196 146 244 142 268 166" stroke="#e88f5a" stroke-width="3" fill="none"/>
<path d="M164 170 h112" stroke="#fff7e6" stroke-width="2.4" stroke-linecap="round"/>
<g stroke="#fff7e6" stroke-width="2"><path d="M188 168v-8M206 166v-9M226 165v-9M246 166v-8M260 168v-7"/></g>
<path d="M214 164 l4 -8 l4 8 z" fill="#fff7e6"/>
</g>
<!-- Han-Markt -->
<g>
<rect x="154" y="96" width="40" height="20" rx="3" fill="#ffefd9" stroke="#e8b87a" stroke-width="1.4"/>
<path d="M150 96 L198 96 L192 84 L156 84 Z" fill="#ff9a6b"/>
<rect x="160" y="100" width="8" height="10" rx="1.5" fill="#ffd166"/><rect x="172" y="100" width="8" height="10" rx="1.5" fill="#ff8f72"/><rect x="184" y="100" width="8" height="10" rx="1.5" fill="#8fd0b0"/>
</g>
<!-- My Khe Strand: Sonnenschirme + Palmen -->
<g>
<path d="M286 112 l4 0 l-2 -22 z" fill="#e8a36a"/>
<path d="M266 92 Q288 74 310 90 L304 94 Q288 82 272 96 Z" fill="#ff8f72"/>
<path d="M270 96 Q288 84 306 96 L302 100 Q288 90 274 100 Z" fill="#ffd166"/>
<path d="M288 112 l0 10" stroke="#d9955a" stroke-width="2"/>
<ellipse cx="300" cy="122" rx="14" ry="3.4" fill="#fff" opacity=".65"/>
<path d="M318 112 Q310 92 320 82 Q326 96 322 112 Z" fill="#8fc98f"/><path d="M320 82 Q336 82 342 94 Q328 92 320 84 Z" fill="#79bd83"/><path d="M320 82 Q304 82 298 94 Q312 92 320 84 Z" fill="#79bd83"/>
<rect x="318" y="112" width="4" height="18" fill="#b48d6a"/>
</g>
<!-- Son-Tra-Guanyin -->
<g>
<path d="M310 78 Q344 42 380 78 Z" fill="#9fd49a"/>
<path d="M344 26 C338 26 335 32 335 38 C335 44 339 48 344 48 C349 48 353 44 353 38 C353 32 350 26 344 26 Z" fill="#ffffff"/>
<path d="M344 48 C334 50 328 58 328 78 L360 78 C360 58 354 50 344 48 Z" fill="#ffffff"/>
<path d="M336 56 Q344 62 352 56" stroke="#d5e6f2" stroke-width="2" fill="none"/>
<circle cx="344" cy="22" r="4" fill="#ffe08c"/>
</g>
<!-- Ba Na Hills Golden Bridge -->
<g>
<path d="M0 190 Q30 160 64 168 Q96 174 118 196 L130 230 L0 280 Z" fill="#a9d9a0"/>
<path d="M0 214 Q34 190 70 200 Q98 208 114 230 L120 280 L0 280 Z" fill="#8fcb8b"/>
<path d="M26 190 C40 172 78 172 92 188" stroke="#ffcf5c" stroke-width="5" fill="none" stroke-linecap="round"/>
<g stroke="#ffe08a" stroke-width="1.6"><path d="M36 182v10M48 178v12M60 177v13M72 179v12M84 183v10"/></g>
<path d="M28 196 C22 182 26 172 36 168 C40 176 38 188 34 196 Z" fill="#f2c9a0"/>
<path d="M90 194 C96 180 92 170 82 166 C78 174 80 186 84 194 Z" fill="#f2c9a0"/>
<path d="M22 182 l8 -4 M26 174 l6 2 M94 180 l-8 -4 M90 172 l-6 2" stroke="#e0b189" stroke-width="1.6" stroke-linecap="round"/>
<path d="M48 214 L58 234 L54 235 L48 222 L42 235 L38 234 Z" fill="#fff3e2" opacity=".8"/>
</g>
<!-- Laternenstadt Hoi An -->
<g>
<rect x="310" y="206" width="20" height="18" rx="2" fill="#ffe6a8"/><path d="M306 206 L334 206 L328 196 L312 196 Z" fill="#e88f5a"/>
<rect x="334" y="212" width="20" height="16" rx="2" fill="#ffe6a8"/><path d="M330 212 L358 212 L352 203 L336 203 Z" fill="#d97a52"/>
<rect x="358" y="208" width="18" height="16" rx="2" fill="#fff0c4"/><path d="M354 208 L380 208 L374 199 L360 199 Z" fill="#e88f5a"/>
<g fill="#ff8f72"><circle cx="308" cy="190" r="4"/><circle cx="324" cy="186" r="4" fill="#ffd166"/><circle cx="342" cy="192" r="4" fill="#8fd0f5"/><circle cx="364" cy="188" r="4" fill="#ffb3c7"/><circle cx="378" cy="196" r="4" fill="#ffd166"/></g>
<path d="M310 198 v-8 M326 196 v-10 M342 200 v-8 M364 196 v-8 M378 204 v-8" stroke="#d9a06a" stroke-width="1.2"/>
<path d="M300 238 C316 232 372 232 398 236" stroke="#ffd9a0" stroke-width="2" fill="none"/>
</g>
<!-- Palme -->
<g><rect x="228" y="60" width="4" height="18" fill="#b48d6a"/><path d="M230 60 Q216 56 210 64 Q222 66 230 62 Z" fill="#79bd83"/><path d="M230 60 Q244 56 250 64 Q238 66 230 62 Z" fill="#79bd83"/><path d="M230 60 Q222 46 230 40 Q238 48 230 60 Z" fill="#8fc98f"/></g>
</svg>`;

  A.bangkok = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="bkkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeecf"/><stop offset=".55" stop-color="#fff7e6"/><stop offset="1" stop-color="#fffaf0"/></linearGradient>
<linearGradient id="bkkRiver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8e8f2"/><stop offset="1" stop-color="#7fd2e8"/></linearGradient>
<linearGradient id="bkkGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe59a"/><stop offset="1" stop-color="#ffb703"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#bkkSky)"/>
<circle cx="330" cy="46" r="28" fill="#ffd98a" opacity=".75"/><circle cx="330" cy="46" r="16" fill="#fff1c2"/>
<g fill="#fff" opacity=".9"><ellipse cx="70" cy="36" rx="26" ry="9"/><ellipse cx="94" cy="31" rx="16" ry="7"/><ellipse cx="240" cy="30" rx="22" ry="8"/></g>
<path d="M0 118 Q80 102 150 114 T300 106 T400 118 L400 150 L0 150 Z" fill="#e6f0dd"/>
<path d="M0 128 Q80 114 150 124 T300 116 T400 128 L400 280 L0 280 Z" fill="#fdf5e6"/>
<!-- Chao-Phraya-Fluss -->
<path d="M150 0 C154 56 122 96 120 140 C118 190 152 222 176 280 L226 280 C204 224 178 194 174 144 C170 98 190 58 196 0 Z" fill="url(#bkkRiver)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6" fill="none"><path d="M136 108 q7 -3 14 0 t14 0"/><path d="M140 186 q7 -3 14 0 t14 0"/><path d="M180 250 q7 -3 14 0 t14 0"/></g>
<path d="M150 118 l20 8 l-4 6 l-18 -6 z" fill="#fff3e2"/><path d="M146 124 l22 8 l-3 4 l-20 -7 z" fill="#ff9a6b"/>
<!-- Wat Arun (Tempel der Morgenröte) -->
<g>
<path d="M92 160 L130 160 L122 128 L100 128 Z" fill="#fff1dc"/>
<path d="M100 128 L104 84 L112 62 L120 84 L122 128 Z" fill="#fff7e8"/>
<g stroke="#ffb38a" stroke-width="2"><path d="M104 122h16M104 112h15M105 102h13M106 92h11M108 82h7"/></g>
<g fill="#8fd0d8"><rect x="102" y="116" width="3" height="6"/><rect x="109" y="112" width="3" height="6"/><rect x="116" y="118" width="3" height="6"/></g>
<path d="M112 62 L112 48" stroke="#ffb703" stroke-width="2.4" stroke-linecap="round"/><circle cx="112" cy="46" r="2.6" fill="#ffd166"/>
<rect x="86" y="160" width="50" height="4" rx="2" fill="#e8c9a2"/>
<path d="M94 164 L90 176 M120 164 L124 176" stroke="#d9b58a" stroke-width="2"/>
</g>
<!-- Großer Palast · Wat Phra Kaeo -->
<g>
<rect x="176" y="118" width="64" height="26" fill="#fff7e8"/>
<path d="M170 118 Q208 96 246 118 L238 110 L178 110 Z" fill="#ff9a6b"/>
<path d="M186 108 Q200 90 214 108 L210 100 L190 100 Z" fill="#6fb97a"/>
<path d="M214 108 Q230 86 246 108 L240 98 L220 98 Z" fill="#ffb703"/>
<path d="M198 100 Q204 74 210 100 Z" fill="url(#bkkGold)"/>
<path d="M226 92 Q234 62 242 92 Z" fill="url(#bkkGold)"/>
<circle cx="204" cy="72" r="2.4" fill="#ffd166"/><circle cx="234" cy="60" r="2.6" fill="#ffd166"/>
<g fill="#e85b42"><rect x="184" y="124" width="5" height="16"/><rect x="198" y="124" width="5" height="16"/><rect x="214" y="124" width="5" height="16"/><rect x="228" y="124" width="5" height="16"/></g>
<rect x="172" y="144" width="72" height="4" rx="2" fill="#e8c9a2"/>
</g>
<!-- Khao San Road (Goldberg-Tempel + Schilder) -->
<g>
<path d="M138 86 Q158 62 178 84 Z" fill="#ffd166"/>
<path d="M148 84 L152 56 L158 48 L164 56 L168 84 Z" fill="url(#bkkGold)"/>
<circle cx="158" cy="46" r="2.6" fill="#ffd166"/>
<rect x="136" y="84" width="44" height="16" rx="3" fill="#fff3e2" stroke="#e8b87a" stroke-width="1.4"/>
<path d="M134 84 L182 84 L176 74 L140 74 Z" fill="#ff9a6b"/>
<rect x="142" y="87" width="9" height="9" rx="1.5" fill="#ff8f72"/><rect x="155" y="87" width="9" height="9" rx="1.5" fill="#ffd166"/><rect x="168" y="87" width="9" height="9" rx="1.5" fill="#8fd0b0"/>
</g>
<!-- Chinatown (Yaowarat) -->
<g>
<rect x="118" y="182" width="5" height="26" fill="#e85b42"/><rect x="152" y="182" width="5" height="26" fill="#e85b42"/>
<path d="M110 180 L165 180 L160 168 L115 168 Z" fill="#e85b42"/>
<path d="M108 168 L167 168 L162 160 L113 160 Z" fill="#ffb703"/>
<rect x="130" y="170" width="15" height="8" rx="2" fill="#ffd166"/>
<circle cx="120" cy="190" r="3.4" fill="#ff5a3c"/><circle cx="155" cy="190" r="3.4" fill="#ff5a3c"/>
<rect x="118" y="206" width="42" height="14" rx="2" fill="#fff1dc" stroke="#e8b87a" stroke-width="1.2"/>
</g>
<!-- ICONSIAM -->
<g>
<rect x="182" y="196" width="44" height="36" rx="4" fill="#e4f2fb" stroke="#9fc8e6" stroke-width="1.5"/>
<rect x="188" y="202" width="10" height="14" rx="1.5" fill="#8fc8ee"/><rect x="200" y="202" width="10" height="14" rx="1.5" fill="#bfe6f2"/><rect x="212" y="202" width="8" height="14" rx="1.5" fill="#8fc8ee"/>
<rect x="190" y="222" width="28" height="6" rx="3" fill="#bfe6f2"/>
<path d="M188 236 q6 -10 12 0 q6 -10 12 0" stroke="#fff" stroke-width="2" fill="none"/>
<circle cx="200" cy="192" r="3" fill="#ffd166"/><circle cx="210" cy="192" r="3" fill="#8fd0b0"/>
</g>
<!-- Chatuchak-Wochenendmarkt -->
<g>
<circle cx="300" cy="70" r="17" fill="#a9dba4"/><circle cx="330" cy="62" r="15" fill="#93cf93"/>
<rect x="288" y="76" width="24" height="16" rx="2" fill="#fff3e2" stroke="#e8b87a" stroke-width="1.2"/>
<path d="M285 76 L315 76 L311 66 L289 66 Z" fill="#ff9a6b"/>
<rect x="314" y="72" width="22" height="18" rx="2" fill="#fff3e2" stroke="#e8b87a" stroke-width="1.2"/>
<path d="M311 72 L339 72 L335 62 L315 62 Z" fill="#ffd166"/>
<rect x="292" y="80" width="6" height="6" fill="#ff8f72"/><rect x="302" y="80" width="6" height="6" fill="#8fd0b0"/><rect x="318" y="78" width="6" height="6" fill="#ff8f72"/><rect x="326" y="78" width="6" height="6" fill="#8fd0f5"/>
</g>
<!-- Tuk-Tuk -->
<g>
<rect x="270" y="222" width="24" height="10" rx="4" fill="#ffd166"/>
<path d="M268 228 Q282 212 296 222 L298 230 L268 230 Z" fill="#3f8fd0"/>
<circle cx="275" cy="234" r="3.4" fill="#5a6b7a"/><circle cx="290" cy="234" r="3.4" fill="#5a6b7a"/>
<rect x="282" y="214" width="8" height="5" rx="2" fill="#ff8f72"/>
</g>
<!-- Landschaftsbaum -->
<g><circle cx="176" cy="176" r="7" fill="#9ed49a"/><circle cx="258" cy="140" r="8" fill="#9ed49a"/><circle cx="360" cy="150" r="9" fill="#9ed49a"/><circle cx="374" cy="162" r="6" fill="#88c78a"/></g>
</svg>`;

  A.taipei = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="tpeSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8edff"/><stop offset=".6" stop-color="#f2f9ff"/><stop offset="1" stop-color="#fff7f0"/></linearGradient>
<linearGradient id="tpeSea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8e8f2"/><stop offset="1" stop-color="#7fd2e8"/></linearGradient>
<linearGradient id="tpe101" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe0d6"/><stop offset="1" stop-color="#5fbfb4"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#tpeSky)"/>
<circle cx="48" cy="40" r="24" fill="#ffe08c" opacity=".8"/><circle cx="48" cy="40" r="14" fill="#fff3c8"/>
<g fill="#fff" opacity=".9"><ellipse cx="120" cy="30" rx="22" ry="8"/><ellipse cx="142" cy="26" rx="14" ry="7"/><ellipse cx="270" cy="30" rx="20" ry="7"/></g>
<!-- Berg -->
<path d="M250 150 Q300 96 350 108 Q380 114 400 96 L400 150 Z" fill="#c0e4c2"/>
<path d="M300 280 Q340 220 400 214 L400 280 Z" fill="#b3ddb8"/>
<path d="M0 152 Q80 134 170 146 T320 138 T400 150 L400 170 L0 170 Z" fill="#e8f2e4"/>
<path d="M0 158 Q80 146 170 154 T320 148 T400 158 L400 280 L0 280 Z" fill="#fdf5ea"/>
<!-- Taiwan-Straße -->
<path d="M0 206 C40 200 76 216 110 238 C140 258 160 264 184 280 L0 280 Z" fill="url(#tpeSea)"/>
<path d="M12 244 q10 -4 20 0 t20 0 M64 266 q10 -4 20 0 t20 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"/>
<!-- Taipei 101 -->
<g>
<path d="M296 196 L322 196 L318 120 L312 96 L308 96 L302 120 Z" fill="url(#tpe101)"/>
<g fill="#e8fbf7" opacity=".85">
<path d="M302 120 L316 120 L317 110 L301 110 Z"/><path d="M302 132 L316 132 L317 122 L301 122 Z"/><path d="M302 144 L316 144 L317 134 L301 134 Z"/><path d="M302 156 L316 156 L317 146 L301 146 Z"/><path d="M302 168 L316 168 L317 158 L301 158 Z"/>
</g>
<rect x="300" y="174" width="18" height="10" rx="2" fill="#fff" opacity=".9"/>
<rect x="309" y="70" width="4" height="28" fill="#8bcfe0"/>
<path d="M309 70 L311 56 L313 70 Z" fill="#ffd166"/>
<path d="M292 196 L326 196 L332 206 L286 206 Z" fill="#d9eaf2"/>
</g>
<!-- Chiang-Kai-shek-Gedächtnishalle -->
<g>
<path d="M186 116 L232 116 L226 104 L192 104 Z" fill="#5f87cf"/>
<rect x="192" y="116" width="34" height="26" fill="#ffffff" stroke="#dfe9f5" stroke-width="1.4"/>
<g fill="#e8eef7"><rect x="198" y="120" width="4" height="18"/><rect x="206" y="120" width="4" height="18"/><rect x="214" y="120" width="4" height="18"/></g>
<path d="M180 144 L238 144 L232 152 L186 152 Z" fill="#e8eef7"/>
<path d="M182 152 L236 152 L230 160 L188 160 Z" fill="#d5dfec"/>
<!-- Haupttor-Bogen -->
<path d="M198 178 L220 178 L220 216 L198 216 Z" fill="none"/>
<rect x="190" y="168" width="5" height="26" fill="#ffffff"/><rect x="222" y="168" width="5" height="26" fill="#ffffff"/>
<path d="M186 168 L231 168 L225 158 L192 158 Z" fill="#5f87cf"/>
<rect x="196" y="176" width="26" height="18" fill="#fff6e6" opacity=".6"/>
</g>
<!-- Ximending Rotes Haus -->
<g>
<path d="M62 138 L104 138 L98 120 L68 120 Z" fill="#e85b52"/>
<rect x="68" y="114" width="30" height="8" fill="#f7c9c4"/>
<path d="M64 114 L102 114 L98 104 L68 104 Z" fill="#d94a42"/>
<rect x="72" y="124" width="8" height="10" fill="#fff3e2"/><rect x="86" y="124" width="8" height="10" fill="#fff3e2"/>
<circle cx="83" cy="108" r="3" fill="#ffd166"/>
<rect x="74" y="138" width="18" height="5" rx="2" fill="#c9433c"/>
</g>
<!-- Longshan-Tempel -->
<g>
<path d="M46 186 Q68 166 90 186 L84 178 L52 178 Z" fill="#e88f5a"/>
<rect x="54" y="186" width="28" height="18" fill="#ff9a6b"/>
<rect x="60" y="190" width="6" height="14" fill="#fff3e2"/><rect x="72" y="190" width="6" height="14" fill="#fff3e2"/>
<path d="M44 204 Q68 194 92 204 L92 210 L44 210 Z" fill="#d97a52"/>
<circle cx="50" cy="192" r="3.4" fill="#ff5a3c"/><circle cx="86" cy="192" r="3.4" fill="#ff5a3c"/>
<rect x="50" y="206" width="36" height="5" rx="2" fill="#e8c9a2"/>
</g>
<!-- Shilin-Nachtmarkt -->
<g>
<rect x="158" y="42" width="24" height="16" rx="2" fill="#fff3e2" stroke="#e8b87a" stroke-width="1.2"/>
<path d="M155 42 L185 42 L181 32 L159 32 Z" fill="#ff8f72"/>
<rect x="186" y="46" width="22" height="14" rx="2" fill="#fff3e2" stroke="#e8b87a" stroke-width="1.2"/>
<path d="M183 46 L211 46 L207 36 L187 36 Z" fill="#ffd166"/>
<rect x="170" y="58" width="22" height="14" rx="2" fill="#fff3e2" stroke="#e8b87a" stroke-width="1.2"/>
<path d="M167 58 L195 58 L191 48 L171 48 Z" fill="#8fd0b0"/>
<g fill="#ffd166"><circle cx="164" cy="26" r="2"/><circle cx="180" cy="24" r="2"/><circle cx="196" cy="28" r="2"/><circle cx="210" cy="24" r="2"/></g>
<path d="M156 22 Q184 10 214 22" stroke="#d9a06a" stroke-width="1.2" fill="none"/>
</g>
<!-- Maokong-Gondel -->
<g>
<circle cx="356" cy="196" r="22" fill="#a9d9a4"/><circle cx="384" cy="180" r="18" fill="#93cf93"/>
<path d="M286 182 L400 148" stroke="#8a9aac" stroke-width="1.6"/>
<rect x="318" y="164" width="12" height="9" rx="3" fill="#ff8f72"/><path d="M324 164 v-5" stroke="#8a9aac" stroke-width="1.6"/><rect x="320" y="166" width="8" height="3" fill="#fff3e2" opacity=".8"/>
<rect x="356" y="154" width="12" height="9" rx="3" fill="#ffd166"/><path d="M362 154 v-5" stroke="#8a9aac" stroke-width="1.6"/><rect x="358" y="156" width="8" height="3" fill="#fff3e2" opacity=".8"/>
<g stroke="#7fbf83" stroke-width="2" fill="none"><path d="M340 214 q10 -6 20 0 t20 0"/><path d="M350 228 q10 -6 20 0 t20 0"/></g>
<path d="M330 240 l10 -20 l10 20 z M360 234 l8 -16 l8 16 z" fill="#8fcb8b"/>
</g>
<!-- Zugbrücken-Pfeiler -->
<g><circle cx="150" cy="196" r="8" fill="#9ed49a"/><rect x="148" y="202" width="4" height="10" fill="#b48d6a"/><circle cx="262" cy="170" r="7" fill="#9ed49a"/></g>
</svg>`;

  A.paris = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="parSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9dcff"/><stop offset=".45" stop-color="#fbeee7"/><stop offset="1" stop-color="#ffe9dc"/></linearGradient>
<linearGradient id="parRiver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe3f7"/><stop offset="1" stop-color="#8cc9ea"/></linearGradient>
<linearGradient id="parT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c79a8d"/><stop offset="1" stop-color="#9c7468"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#parSky)"/>
<circle cx="344" cy="58" r="30" fill="#ffd48a" opacity=".7"/><circle cx="344" cy="58" r="18" fill="#ffe9b8"/>
<g fill="#fff" opacity=".85"><ellipse cx="70" cy="44" rx="26" ry="8"/><ellipse cx="94" cy="38" rx="16" ry="7"/><ellipse cx="214" cy="28" rx="20" ry="7"/><ellipse cx="240" cy="24" rx="13" ry="6"/></g>
<path d="M0 132 Q90 116 170 128 T320 120 T400 132 L400 158 L0 158 Z" fill="#e8e1f2"/>
<path d="M0 140 Q90 128 170 136 T320 130 T400 140 L400 280 L0 280 Z" fill="#fdf4ec"/>
<!-- Seine -->
<path d="M0 232 C70 212 110 226 160 196 C204 170 244 196 300 182 C344 170 372 156 400 152 L400 184 C368 190 340 200 304 210 C244 228 206 202 168 226 C120 256 70 250 0 264 Z" fill="url(#parRiver)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".65" fill="none"><path d="M70 232 q9 -4 18 0 t18 0"/><path d="M220 200 q9 -4 18 0 t18 0"/><path d="M330 184 q9 -4 18 0 t18 0"/></g>
<!-- Ausflugsschiff -->
<g><path d="M160 222 q20 10 40 0 l-4 8 h-32 z" fill="#fff" stroke="#9fc9e2" stroke-width="1.4"/><rect x="172" y="214" width="16" height="8" rx="2" fill="#ffe0a8"/><circle cx="180" cy="211" r="2.6" fill="#ff9a6b"/></g>
<!-- Eiffelturm -->
<g>
<path d="M76 194 L60 194 L74 150 L78 150 Z" fill="url(#parT)"/>
<path d="M84 194 L100 194 L86 150 L82 150 Z" fill="url(#parT)"/>
<path d="M74 150 L86 150 L81 92 L79 92 Z" fill="url(#parT)"/>
<path d="M79 92 L80 60" stroke="#8f6a5e" stroke-width="2.6" stroke-linecap="round"/>
<g stroke="#f3ddd2" stroke-width="1.2" opacity=".8"><path d="M68 178h24M71 164h18M75 148h10M77 132h6"/></g>
<rect x="70" y="136" width="20" height="6" rx="2" fill="#f6e3d8"/>
<rect x="72" y="112" width="16" height="5" rx="2" fill="#f6e3d8"/>
<path d="M70 176 L80 160 L90 176" stroke="#8f6a5e" stroke-width="2" fill="none"/>
<path d="M60 194 h40" stroke="#8f6a5e" stroke-width="2.4" stroke-linecap="round"/>
</g>
<!-- Arc de Triomphe -->
<g>
<rect x="44" y="70" width="40" height="28" rx="2" fill="#f0dcc2"/>
<path d="M42 70 L86 70 L82 62 L46 62 Z" fill="#e3caa8"/>
<path d="M56 98 L56 82 Q64 74 72 82 L72 98 Z" fill="#d9bfa0"/>
<path d="M48 78 h8 M72 78 h8" stroke="#ffcf5c" stroke-width="2"/>
</g>
<!-- Sacré-Cœur -->
<g>
<path d="M180 70 Q206 46 234 72 L234 82 L180 82 Z" fill="#e9dff2"/>
<rect x="190" y="66" width="32" height="16" fill="#fffaf5" stroke="#e6d9ef" stroke-width="1.2"/>
<circle cx="206" cy="56" r="9" fill="#fffaf5" stroke="#e6d9ef" stroke-width="1.2"/>
<rect x="190" y="58" width="7" height="12" rx="3" fill="#fffaf5" stroke="#e6d9ef" stroke-width="1"/>
<rect x="215" y="58" width="7" height="12" rx="3" fill="#fffaf5" stroke="#e6d9ef" stroke-width="1"/>
<rect x="203" y="50" width="6" height="8" rx="3" fill="#fffaf5" stroke="#e6d9ef" stroke-width="1"/>
<path d="M206 46 L206 40" stroke="#c9b5d9" stroke-width="1.6"/>
<path d="M196 82 L196 76 Q206 70 216 76 L216 82 Z" fill="#d9c6e6"/>
</g>
<!-- Louvre -->
<g>
<rect x="222" y="112" width="62" height="22" fill="#f3e4d0" stroke="#e0cdb3" stroke-width="1.4"/>
<path d="M220 112 L286 112 L281 104 L225 104 Z" fill="#c9bfd9"/>
<g fill="#d9c9b4"><rect x="228" y="116" width="4" height="14"/><rect x="238" y="116" width="4" height="14"/><rect x="264" y="116" width="4" height="14"/><rect x="274" y="116" width="4" height="14"/></g>
<path d="M244 136 L258 136 L254 116 L248 116 Z" fill="#bfe6f7" opacity=".9"/>
<path d="M244 136 L258 136 L254 116 L248 116 Z" fill="none" stroke="#a6d4ea" stroke-width="1.3"/>
</g>
<!-- Musée d’Orsay -->
<g>
<rect x="150" y="128" width="50" height="24" rx="2" fill="#f6e9d9" stroke="#e0cdb3" stroke-width="1.4"/>
<path d="M148 128 Q175 112 202 128 L198 121 L152 121 Z" fill="#bfd4e8"/>
<circle cx="175" cy="138" r="6" fill="#fff" stroke="#d9c2a2" stroke-width="1.6"/>
<path d="M175 138 V134 M175 138 L178 140" stroke="#9c8a75" stroke-width="1.2"/>
</g>
<!-- Notre-Dame -->
<g>
<rect x="292" y="164" width="16" height="42" fill="#e6d6c6"/><rect x="318" y="164" width="16" height="42" fill="#e6d6c6"/>
<rect x="308" y="178" width="10" height="28" fill="#e6d6c6"/>
<path d="M292 164 L300 148 L308 164 Z M318 164 L326 148 L334 164 Z" fill="#c8b6a6"/>
<circle cx="312" cy="186" r="5" fill="#ffd166" opacity=".8"/>
<path d="M308 178 L308 158" stroke="#b8a696" stroke-width="2"/>
<path d="M318 206 L318 192 Q324 186 330 192 L330 206 Z" fill="#cdbba9"/>
<path d="M288 206 h64" stroke="#cdbba9" stroke-width="2.4" stroke-linecap="round"/>
</g>
<!-- Baum und Straßenlaterne -->
<g>
<circle cx="128" cy="176" r="9" fill="#a9d3a0"/><rect x="126" y="182" width="3" height="10" fill="#b48d6a"/>
<circle cx="276" cy="152" r="8" fill="#a9d3a0"/><rect x="274.5" y="158" width="3" height="10" fill="#b48d6a"/>
<circle cx="36" cy="196" r="9" fill="#a9d3a0"/><rect x="34" y="202" width="3" height="10" fill="#b48d6a"/>
<path d="M350 214 v-22" stroke="#8f7a68" stroke-width="2"/><circle cx="350" cy="190" r="4" fill="#ffe08c"/>
</g>
</svg>`;

  A.jeju = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="jjuSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfefff"/><stop offset=".55" stop-color="#eefaff"/><stop offset="1" stop-color="#f6fff0"/></linearGradient>
<linearGradient id="jjuSea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9e8f2"/><stop offset="1" stop-color="#5fcfdf"/></linearGradient>
<linearGradient id="jjuLand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9eca9"/><stop offset="1" stop-color="#a3d98f"/></linearGradient>
<linearGradient id="jjuHall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb9b0"/><stop offset="1" stop-color="#5a9d8f"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#jjuSea)"/>
<circle cx="52" cy="42" r="26" fill="#ffe08c" opacity=".85"/><circle cx="52" cy="42" r="15" fill="#fff3c8"/>
<g fill="#fff" opacity=".9"><ellipse cx="130" cy="30" rx="22" ry="8"/><ellipse cx="150" cy="26" rx="14" ry="7"/><ellipse cx="300" cy="36" rx="20" ry="7"/><ellipse cx="220" cy="20" rx="16" ry="6"/></g>
<g stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6" fill="none"><path d="M20 210 q9 -4 18 0 t18 0"/><path d="M330 120 q9 -4 18 0 t18 0"/><path d="M350 250 q9 -4 18 0 t18 0"/><path d="M60 258 q9 -4 18 0 t18 0"/><path d="M290 262 q9 -4 18 0 t18 0"/></g>
<!-- Insel Jeju -->
<path d="M22 150 C36 104 100 62 190 48 C270 36 350 52 380 100 C398 126 392 170 370 200 C340 242 280 262 200 264 C120 266 56 236 32 196 C22 180 18 164 22 150 Z" fill="url(#jjuLand)"/>
<path d="M40 150 C70 120 130 110 190 122 C260 136 330 128 376 116" stroke="#e0f3c8" stroke-width="6" fill="none" opacity=".5" stroke-linecap="round"/>
<!-- Hallasan -->
<g>
<path d="M134 176 Q166 114 196 104 Q220 120 238 176 Z" fill="url(#jjuHall)"/>
<ellipse cx="192" cy="112" rx="15" ry="5" fill="#d7f3f4"/>
<ellipse cx="192" cy="110" rx="9" ry="3" fill="#bfe9ec"/>
<path d="M170 142 Q188 132 208 142" stroke="#e8f7ea" stroke-width="3" fill="none" opacity=".5"/>
<g fill="#fff" opacity=".75"><ellipse cx="160" cy="130" rx="14" ry="4"/><ellipse cx="226" cy="122" rx="12" ry="4"/></g>
</g>
<!-- Seongsan Ilchulbong -->
<g>
<circle cx="344" cy="188" r="18" fill="#ffc46a" opacity=".85"/>
<path d="M320 232 Q340 194 368 194 Q382 206 386 232 Z" fill="#8fc78c"/>
<path d="M338 216 Q356 204 376 216" stroke="#6fa877" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M318 234 Q352 242 390 234" stroke="#fff3d2" stroke-width="3" fill="none" opacity=".7"/>
</g>
<!-- Leuchtturm Seopjikoji -->
<g>
<path d="M292 206 L308 206 L304 186 L296 186 Z" fill="#fff" stroke="#f0b98f" stroke-width="1.2"/>
<path d="M296 186 L304 186 L302 176 L298 176 Z" fill="#ff8f72"/>
<path d="M298 176 L302 176" stroke="#fff" stroke-width="2"/>
<path d="M286 208 Q300 200 314 208" stroke="#ffe0a8" stroke-width="3" fill="none"/>
</g>
<!-- Manjanggul-Höhle -->
<g>
<path d="M278 86 Q298 66 322 86 L322 96 L278 96 Z" fill="#8a7f9c"/>
<path d="M286 96 L286 84 Q298 74 310 84 L310 96 Z" fill="#4b4560"/>
<path d="M282 96 h38" stroke="#6a627f" stroke-width="3" stroke-linecap="round"/>
<circle cx="328" cy="88" r="5" fill="#9fd49a"/><circle cx="274" cy="90" r="4" fill="#9fd49a"/>
</g>
<!-- Saryeoni-Waldweg -->
<g>
<g fill="#6fb47a"><path d="M226 132 L236 96 L246 132 Z"/><path d="M240 136 L250 102 L260 136 Z"/><path d="M214 136 L224 106 L234 136 Z"/></g>
<g fill="#89c78d"><path d="M230 140 L238 116 L246 140 Z"/></g>
<rect x="234" y="132" width="4" height="10" fill="#8a6f52"/><rect x="248" y="134" width="4" height="10" fill="#8a6f52"/><rect x="222" y="136" width="4" height="8" fill="#8a6f52"/>
<path d="M228 152 Q242 146 256 152 Q270 158 284 152" stroke="#fff3d2" stroke-width="4" fill="none" opacity=".8" stroke-linecap="round"/>
</g>
<!-- Yongduam -->
<g>
<path d="M146 58 Q156 44 168 50 Q178 54 180 64 L170 70 L154 70 Z" fill="#7f8fa6"/>
<path d="M152 52 L148 42 L158 48 Z" fill="#7f8fa6"/>
<circle cx="164" cy="54" r="1.8" fill="#243447"/>
<path d="M142 72 Q160 78 182 70" stroke="#fff" stroke-width="2.4" fill="none" opacity=".8" stroke-linecap="round"/>
</g>
<!-- Hyeopjae-Strand -->
<g>
<path d="M30 128 C42 116 68 116 80 128 C68 140 42 140 30 128 Z" fill="#fff3d2"/>
<path d="M28 126 C44 114 68 114 82 126" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/>
<path d="M56 122 Q50 104 58 96 Q66 106 62 122 Z" fill="#7fc28a"/>
<path d="M58 96 Q74 94 80 106 Q66 104 58 98 Z" fill="#6fb47a"/><path d="M58 96 Q42 94 36 106 Q50 104 58 98 Z" fill="#6fb47a"/>
<rect x="56" y="122" width="3.4" height="14" fill="#b48d6a"/>
<ellipse cx="46" cy="132" rx="12" ry="3" fill="#fff" opacity=".6"/>
</g>
<!-- Dolhareubang + Mandarinensbaum -->
<g>
<path d="M92 200 L100 200 L102 192 L90 192 Z" fill="#9aa3ad"/>
<rect x="88" y="200" width="16" height="18" rx="5" fill="#aeb6bf"/>
<path d="M88 196 Q96 188 104 196" stroke="#9aa3ad" stroke-width="4" stroke-linecap="round"/>
<circle cx="92" cy="206" r="1.6" fill="#33414f"/><circle cx="100" cy="206" r="1.6" fill="#33414f"/>
<path d="M94 212 h4" stroke="#33414f" stroke-width="1.4" stroke-linecap="round"/>
<circle cx="70" cy="232" r="12" fill="#7fc28a"/><circle cx="114" cy="240" r="10" fill="#8acb90"/>
<g fill="#ff9a3d"><circle cx="64" cy="230" r="2.6"/><circle cx="74" cy="236" r="2.6"/><circle cx="110" cy="238" r="2.4"/><circle cx="118" cy="244" r="2.4"/></g>
</g>
<!-- Vulkanhügel (Oreum) -->
<g fill="#bbe4a0" opacity=".85"><path d="M250 238 Q268 216 286 238 Z"/><path d="M300 250 Q316 232 332 250 Z"/><path d="M150 246 Q164 230 178 246 Z"/></g>
</svg>`;

  window.REISEYO_MAP_ART = A;
})();
