/* DepartYO — illustrated city map SVG art (pastel vectors · zero text · pins/labels are HTML overlays) */
(function () {
  'use strict';
  var A = {};

  A['new-york'] = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="nySky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe7ff"/><stop offset=".55" stop-color="#ffe9d2"/><stop offset="1" stop-color="#fff7ec"/></linearGradient>
<linearGradient id="nyWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd9ec"/><stop offset="1" stop-color="#6dc0de"/></linearGradient>
<linearGradient id="nyGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe2fb"/><stop offset="1" stop-color="#7fb6e0"/></linearGradient>
<linearGradient id="nyBld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4e6cf"/><stop offset="1" stop-color="#dcc6a5"/></linearGradient>
<linearGradient id="nyCopper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdecb"/><stop offset="1" stop-color="#67b9a2"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#nySky)"/>
<circle cx="338" cy="46" r="30" fill="#ffd98a" opacity=".65"/>
<circle cx="338" cy="46" r="17" fill="#fff1c2"/>
<g fill="#fff" opacity=".9"><ellipse cx="86" cy="34" rx="26" ry="9"/><ellipse cx="110" cy="27" rx="17" ry="8"/><ellipse cx="250" cy="24" rx="22" ry="8"/><ellipse cx="272" cy="20" rx="14" ry="6"/></g>
<path d="M0 120 Q80 104 160 116 T300 110 T400 120 L400 215 L0 215 Z" fill="#e9f1e6"/>
<path d="M0 128 Q80 116 160 126 T300 120 T400 128 L400 215 L0 215 Z" fill="#f7edda"/>
<!-- Central Park -->
<g>
<path d="M126 46 Q168 26 214 44 Q228 66 206 78 Q168 86 138 76 Q120 62 126 46 Z" fill="#cfe9b8"/>
<circle cx="146" cy="52" r="9" fill="#9ed49a"/><circle cx="164" cy="44" r="8" fill="#88c78a"/><circle cx="184" cy="50" r="9" fill="#9ed49a"/><circle cx="198" cy="60" r="7" fill="#88c78a"/><circle cx="160" cy="64" r="7" fill="#9ed49a"/>
<path d="M136 70 Q168 80 204 70" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>
</g>
<!-- Manhattan skyline -->
<g>
<rect x="150" y="140" width="20" height="75" rx="2" fill="#e6d8c2"/>
<rect x="172" y="128" width="22" height="87" rx="2" fill="url(#nyBld)"/>
<rect x="196" y="118" width="24" height="97" rx="2" fill="#d9e9f7"/>
<rect x="264" y="136" width="22" height="79" rx="2" fill="url(#nyBld)"/>
<rect x="288" y="104" width="26" height="111" rx="2" fill="url(#nyBld)"/>
<rect x="316" y="142" width="18" height="73" rx="2" fill="#e6d8c2"/>
<rect x="336" y="126" width="20" height="89" rx="2" fill="#d9e9f7"/>
<g fill="#fff" opacity=".65"><rect x="176" y="136" width="4" height="6"/><rect x="184" y="136" width="4" height="6"/><rect x="176" y="150" width="4" height="6"/><rect x="184" y="150" width="4" height="6"/><rect x="176" y="164" width="4" height="6"/><rect x="184" y="164" width="4" height="6"/><rect x="270" y="146" width="4" height="6"/><rect x="278" y="146" width="4" height="6"/><rect x="270" y="160" width="4" height="6"/><rect x="278" y="160" width="4" height="6"/><rect x="294" y="116" width="4" height="6"/><rect x="302" y="116" width="4" height="6"/><rect x="310" y="116" width="4" height="6"/><rect x="294" y="132" width="4" height="6"/><rect x="302" y="132" width="4" height="6"/><rect x="310" y="132" width="4" height="6"/><rect x="294" y="148" width="4" height="6"/><rect x="302" y="148" width="4" height="6"/><rect x="342" y="138" width="4" height="6"/><rect x="348" y="138" width="4" height="6"/></g>
</g>
<!-- Empire State Building -->
<g>
<rect x="234" y="96" width="20" height="119" fill="#f3e3c6" stroke="#fff" stroke-width="1"/>
<rect x="238" y="70" width="12" height="28" fill="#f3e3c6" stroke="#fff" stroke-width="1"/>
<rect x="242" y="52" width="4" height="20" fill="#f3e3c6"/>
<rect x="243" y="34" width="2" height="20" fill="#9aa9ba"/>
<g stroke="#c9b491" stroke-width="1"><path d="M236 110h16M236 122h16M236 134h16M236 146h16M236 158h16M236 170h16M236 182h16M240 82h8M240 92h8"/></g>
</g>
<!-- One World Trade Center -->
<g>
<path d="M304 96 L320 96 L316 215 L308 215 Z" fill="url(#nyGlass)" stroke="#fff" stroke-width="1"/>
<path d="M312 30 L312 96" stroke="#9aa9ba" stroke-width="2"/>
<path d="M304 96 L320 96 L318 130 L306 130 Z" fill="#d8eefc" opacity=".8"/>
<path d="M312 112 L312 215" stroke="#fff" stroke-width="1" opacity=".6"/>
</g>
<!-- Times Square billboards -->
<g>
<rect x="188" y="160" width="34" height="44" rx="3" fill="#ffffff" opacity=".9"/>
<rect x="190" y="163" width="14" height="18" rx="2" fill="#ff6a4d"/><rect x="206" y="163" width="14" height="8" rx="2" fill="#2bb3f0"/><rect x="206" y="173" width="14" height="8" rx="2" fill="#ffcf5c"/>
<rect x="190" y="183" width="30" height="8" rx="2" fill="#7fc8a0"/><rect x="190" y="193" width="20" height="7" rx="2" fill="#b49bea"/>
</g>
<!-- Statue of Liberty -->
<g>
<rect x="44" y="150" width="34" height="65" rx="3" fill="url(#nyBld)" stroke="#fff" stroke-width="1.5"/>
<rect x="40" y="144" width="42" height="10" rx="3" fill="#efdfc4" stroke="#fff" stroke-width="1.5"/>
<path d="M52 128 Q61 116 70 128 L68 144 L54 144 Z" fill="url(#nyCopper)"/>
<circle cx="61" cy="118" r="9" fill="url(#nyCopper)"/>
<path d="M53 112 l-2 -8 l5 5 l1 -9 l4 8 l4 -8 l1 9 l5 -5 l-2 8 z" fill="#7ec8b0"/>
<path d="M69 124 Q78 118 78 104" stroke="#67b9a2" stroke-width="5" fill="none" stroke-linecap="round"/>
<circle cx="78" cy="101" r="5" fill="#ffcf5c" stroke="#fff" stroke-width="1.5"/>
<path d="M55 144 L66 144 L66 168 L55 168 Z" fill="#ffd166" opacity=".35"/>
<g stroke="#fff" stroke-width="1.2" opacity=".7"><path d="M56 144v24M61 144v24M65 144v24"/></g>
</g>
<!-- Brooklyn Bridge -->
<g>
<rect x="96" y="150" width="14" height="60" rx="2" fill="#cdbfa8" stroke="#fff" stroke-width="1.5"/>
<rect x="146" y="150" width="14" height="60" rx="2" fill="#cdbfa8" stroke="#fff" stroke-width="1.5"/>
<path d="M100 158 H156" stroke="#cdbfa8" stroke-width="5"/>
<path d="M96 158 Q103 150 110 158 Q117 150 124 158 Q131 150 138 158 Q145 150 152 158" stroke="#b8a78d" stroke-width="2" fill="none"/>
<path d="M66 182 Q110 160 170 182" stroke="#b8a78d" stroke-width="2.5" fill="none"/>
<path d="M126 218 L126 152 M140 182 L140 150" stroke="#b8a78d" stroke-width="1.6"/>
<rect x="62" y="180" width="118" height="6" rx="2" fill="#e6d8c2" stroke="#fff" stroke-width="1"/>
<g stroke="#fff" stroke-width="1.4" opacity=".8"><path d="M66 180 L70 171 M90 180 L93 166 M120 180 L124 160 M160 180 L156 164 M176 180 L173 171"/></g>
</g>
<!-- water -->
<path d="M0 214 L400 214 L400 280 L0 280 Z" fill="url(#nyWater)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55" fill="none"><path d="M30 232 q9 -4 18 0 t18 0"/><path d="M120 246 q9 -4 18 0 t18 0"/><path d="M300 254 q9 -4 18 0 t18 0"/><path d="M230 232 q9 -4 18 0 t18 0"/></g>
<!-- 9/11 Memorial pool -->
<g>
<rect x="244" y="220" width="44" height="30" rx="4" fill="#3f6f8c" stroke="#fff" stroke-width="2"/>
<rect x="252" y="227" width="28" height="16" rx="2" fill="#bfe4f7"/>
<path d="M266 232 L266 240 M262 236 L270 236" stroke="#6fa9c9" stroke-width="1.5"/>
</g>
<!-- yellow cab -->
<g>
<rect x="320" y="240" width="46" height="14" rx="5" fill="#ffcf3c" stroke="#fff" stroke-width="1.5"/>
<path d="M330 240 q4 -9 14 -9 q10 0 13 9 z" fill="#ffd95e" stroke="#fff" stroke-width="1.5"/>
<circle cx="334" cy="255" r="4.5" fill="#3a4a5a"/><circle cx="334" cy="255" r="2" fill="#dfe8f0"/>
<circle cx="354" cy="255" r="4.5" fill="#3a4a5a"/><circle cx="354" cy="255" r="2" fill="#dfe8f0"/>
</g>
<!-- trees -->
<g><circle cx="384" cy="180" r="10" fill="#9ed49a"/><circle cx="372" cy="188" r="7" fill="#88c78a"/><rect x="382" y="190" width="3" height="12" fill="#b48d6a"/></g>
</svg>
`;

  A['las-vegas'] = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="lvSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd1a6"/><stop offset=".45" stop-color="#ffe4c4"/><stop offset="1" stop-color="#fff6e8"/></linearGradient>
<linearGradient id="lvRoad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9bfd6"/><stop offset="1" stop-color="#e9e2ef"/></linearGradient>
<linearGradient id="lvSun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#ff7a59"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#lvSky)"/>
<circle cx="322" cy="92" r="38" fill="#ffd27a" opacity=".65"/>
<circle cx="322" cy="92" r="24" fill="url(#lvSun)"/>
<g fill="#fff" opacity=".7"><ellipse cx="80" cy="34" rx="28" ry="8"/><ellipse cx="104" cy="28" rx="16" ry="7"/><ellipse cx="240" cy="30" rx="22" ry="7"/></g>
<!-- red rock mountains -->
<g>
<path d="M0 118 L30 84 L52 104 L72 80 L104 118 Z" fill="#e8a07b"/>
<path d="M0 132 L40 110 L86 132 Z" fill="#f3bf9b"/>
<path d="M18 104 L30 88 L42 104 Z" fill="#d98a69"/>
</g>
<!-- distant hills -->
<path d="M90 132 Q150 108 220 126 T400 120 L400 152 L0 152 L0 132 Z" fill="#f5d2b3"/>
<!-- desert floor -->
<path d="M0 140 Q120 132 220 140 T400 138 L400 280 L0 280 Z" fill="#f4e0c2"/>
<!-- road strip -->
<path d="M0 262 C90 226 190 196 400 168 L400 196 C240 220 120 246 40 280 Z" fill="url(#lvRoad)"/>
<g stroke="#fff" stroke-width="2" stroke-dasharray="7 7" opacity=".85" fill="none"><path d="M26 270 C110 234 210 206 396 180"/></g>
<!-- Luxor pyramid -->
<g>
<path d="M40 232 L80 128 L120 232 Z" fill="#e9c98e" stroke="#fff" stroke-width="1.5"/>
<path d="M80 128 L80 232 L120 232 Z" fill="#d9b273" opacity=".75"/>
<g stroke="#fff" stroke-width="1" opacity=".45"><path d="M60 196 H104 M50 214 H114 M70 162 H94"/></g>
<path d="M80 128 L74 44 L90 34 L86 128 Z" fill="#fff8d6" opacity=".55"/>
</g>
<!-- castle -->
<g>
<rect x="122" y="196" width="34" height="25" rx="2" fill="#e7d7f2" stroke="#fff" stroke-width="1.2"/>
<rect x="124" y="180" width="9" height="18" fill="#d8c5ec"/><rect x="137" y="172" width="9" height="26" fill="#d8c5ec"/><rect x="149" y="180" width="9" height="18" fill="#d8c5ec"/>
<path d="M122 180 l5 -8 l5 8 z M135 172 l6 -9 l6 9 z M147 180 l5 -8 l5 8 z" fill="#ff8f72"/>
</g>
<!-- Bellagio resort + fountains -->
<g>
<rect x="168" y="126" width="70" height="44" rx="4" fill="#fbeed9" stroke="#fff" stroke-width="1.5"/>
<rect x="176" y="136" width="54" height="26" rx="2" fill="#d9b98f" opacity=".8"/>
<g fill="#fff" opacity=".8"><rect x="180" y="140" width="5" height="8"/><rect x="190" y="140" width="5" height="8"/><rect x="200" y="140" width="5" height="8"/><rect x="210" y="140" width="5" height="8"/><rect x="220" y="140" width="5" height="8"/></g>
<path d="M160 178 Q178 138 196 178 Q214 138 232 178" stroke="#8fd6f4" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<g fill="#bfe9fb"><circle cx="170" cy="168" r="3"/><circle cx="186" cy="156" r="3"/><circle cx="204" cy="156" r="3"/><circle cx="222" cy="168" r="3"/></g>
<ellipse cx="196" cy="184" rx="44" ry="9" fill="#8fd6f4" opacity=".55"/>
</g>
<!-- High Roller -->
<g>
<circle cx="272" cy="120" r="34" fill="none" stroke="#fff" stroke-width="4"/>
<circle cx="272" cy="120" r="34" fill="none" stroke="#7fb8e0" stroke-width="2"/>
<g stroke="#9cc8e8" stroke-width="1.4"><path d="M272 86 V154 M238 120 H306 M248 96 L296 144 M296 96 L248 144"/></g>
<g fill="#ff8f72"><circle cx="272" cy="86" r="4"/><circle cx="306" cy="120" r="4"/><circle cx="272" cy="154" r="4"/><circle cx="238" cy="120" r="4"/><circle cx="296" cy="96" r="4"/><circle cx="248" cy="144" r="4"/><circle cx="296" cy="144" r="4"/><circle cx="248" cy="96" r="4"/></g>
<path d="M258 200 L272 150 L286 200" stroke="#b8c6d6" stroke-width="4" fill="none" stroke-linecap="round"/>
<rect x="252" y="198" width="40" height="8" rx="3" fill="#cdd8e6" stroke="#fff" stroke-width="1"/>
</g>
<!-- Paris Eiffel replica -->
<g>
<path d="M336 196 L344 80 L352 196 M344 80 L341 196 M344 80 L347 196" stroke="#b99c72" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M338 150 H350 M341 122 H347" stroke="#b99c72" stroke-width="3"/>
<circle cx="344" cy="76" r="3" fill="#ffcf5c"/>
</g>
<!-- neon canopy (Fremont) -->
<g>
<path d="M318 30 Q352 18 390 30 L390 52 Q352 40 318 52 Z" fill="#6d5bd0" opacity=".85"/>
<g fill="#ffd166"><circle cx="332" cy="40" r="2.6"/><circle cx="346" cy="36" r="2.6"/><circle cx="360" cy="34" r="2.6"/><circle cx="374" cy="36" r="2.6"/><circle cx="384" cy="40" r="2.6"/></g>
<g fill="#7fe3d4"><circle cx="338" cy="46" r="2"/><circle cx="354" cy="42" r="2"/><circle cx="368" cy="42" r="2"/><circle cx="380" cy="46" r="2"/></g>
</g>
<!-- cactus + palms -->
<g>
<rect x="20" y="196" width="5" height="26" rx="2" fill="#7fb88f"/><path d="M22 210 h-8 v-10 h3 v7 h5 z M24 204 h8 v-9 h-3 v6 h-5 z" fill="#7fb88f"/>
<rect x="380" y="190" width="4" height="30" rx="2" fill="#b48d6a"/>
<g fill="#7fc28a"><circle cx="382" cy="176" r="12"/><circle cx="370" cy="184" r="8"/><circle cx="394" cy="184" r="8"/></g>
</g>
<!-- welcome sign -->
<g>
<rect x="62" y="246" width="4" height="26" fill="#a8b4c2"/><rect x="96" y="246" width="4" height="26" fill="#a8b4c2"/>
<path d="M40 246 L82 218 L124 246 L82 274 Z" fill="#ff6a4d" stroke="#fff" stroke-width="2"/>
<path d="M52 246 L82 226 L112 246 L82 266 Z" fill="#fff8ec"/>
<g fill="#ffcf5c"><circle cx="82" cy="234" r="3"/></g>
<path d="M66 250 h32" stroke="#ff6a4d" stroke-width="4" stroke-linecap="round"/>
<path d="M70 256 h24" stroke="#2bb3f0" stroke-width="3" stroke-linecap="round"/>
</g>
<!-- little lights -->
<g fill="#ffd166" opacity=".9"><circle cx="130" cy="120" r="2"/><circle cx="163" cy="112" r="2"/><circle cx="246" cy="108" r="2"/><circle cx="310" cy="150" r="2"/><circle cx="228" cy="150" r="2"/></g>
</svg>
`;

  A['los-angeles'] = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="laSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3ff"/><stop offset=".55" stop-color="#eaf6ff"/><stop offset="1" stop-color="#fff5e6"/></linearGradient>
<linearGradient id="laSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcf0"/><stop offset="1" stop-color="#6cc2e0"/></linearGradient>
<linearGradient id="laHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe8b4"/><stop offset="1" stop-color="#a9d394"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#laSky)"/>
<circle cx="52" cy="42" r="26" fill="#ffe08c" opacity=".8"/><circle cx="52" cy="42" r="15" fill="#fff3c8"/>
<g fill="#fff" opacity=".9"><ellipse cx="150" cy="30" rx="24" ry="8"/><ellipse cx="172" cy="25" rx="15" ry="7"/><ellipse cx="300" cy="36" rx="20" ry="7"/></g>
<!-- hills -->
<path d="M0 132 Q70 92 150 106 Q220 70 300 66 Q350 62 400 80 L400 168 L0 168 Z" fill="url(#laHill)"/>
<path d="M0 150 Q80 122 170 132 T340 120 T400 128 L400 200 L0 200 Z" fill="#e4f1d8"/>
<!-- Hollywood sign on the hillside -->
<g fill="#ffffff" stroke="#dce9f3" stroke-width=".8">
<rect x="238" y="44" width="7" height="12" rx="1"/><rect x="248" y="42" width="7" height="12" rx="1"/><rect x="258" y="41" width="7" height="12" rx="1"/><rect x="268" y="40" width="7" height="12" rx="1"/><rect x="278" y="41" width="7" height="12" rx="1"/>
<rect x="288" y="42" width="7" height="12" rx="1"/><rect x="298" y="43" width="7" height="12" rx="1"/><rect x="308" y="44" width="7" height="12" rx="1"/><rect x="318" y="45" width="7" height="12" rx="1"/>
</g>
<!-- Griffith Observatory -->
<g>
<rect x="190" y="74" width="40" height="18" rx="2" fill="#fff7ea" stroke="#fff" stroke-width="1.4"/>
<path d="M196 74 Q210 54 224 74 Z" fill="#e6dccb" stroke="#fff" stroke-width="1.4"/>
<rect x="207" y="46" width="6" height="12" fill="#fff7ea"/>
<rect x="180" y="84" width="60" height="8" rx="2" fill="#e9dfce" stroke="#fff" stroke-width="1.2"/>
</g>
<!-- Downtown skyline -->
<g>
<rect x="252" y="112" width="18" height="64" rx="2" fill="#cfe1f2"/>
<rect x="272" y="92" width="22" height="84" rx="2" fill="#b9d3ea"/>
<rect x="296" y="116" width="16" height="60" rx="2" fill="#d9e8f5"/>
<rect x="314" y="100" width="20" height="76" rx="2" fill="#c2d8ec"/>
<rect x="336" y="122" width="16" height="54" rx="2" fill="#d9e8f5"/>
<rect x="354" y="108" width="20" height="68" rx="2" fill="#b9d3ea"/>
<g fill="#fff" opacity=".7"><rect x="276" y="100" width="4" height="6"/><rect x="284" y="100" width="4" height="6"/><rect x="276" y="112" width="4" height="6"/><rect x="284" y="112" width="4" height="6"/><rect x="276" y="124" width="4" height="6"/><rect x="284" y="124" width="4" height="6"/><rect x="358" y="116" width="4" height="6"/><rect x="366" y="116" width="4" height="6"/><rect x="318" y="108" width="4" height="6"/><rect x="326" y="108" width="4" height="6"/><rect x="318" y="122" width="4" height="6"/><rect x="326" y="122" width="4" height="6"/></g>
<path d="M300 152 Q312 132 324 152 Z" fill="#dcd2f0" stroke="#fff" stroke-width="1"/>
<rect x="298" y="150" width="28" height="26" rx="2" fill="#e8e0f5" stroke="#fff" stroke-width="1"/>
</g>
<!-- street/ground -->
<path d="M0 172 Q120 164 240 168 T400 164 L400 280 L0 280 Z" fill="#fdf4e6"/>
<!-- ocean (bottom-left) -->
<path d="M0 206 L152 198 L158 280 L0 280 Z" fill="url(#laSea)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6" fill="none"><path d="M18 228 q9 -4 18 0 t18 0"/><path d="M70 246 q9 -4 18 0 t18 0"/><path d="M26 262 q9 -4 18 0 t18 0"/></g>
<!-- Santa Monica pier + Ferris wheel -->
<g>
<rect x="20" y="196" width="116" height="7" rx="2" fill="#e3cfae" stroke="#fff" stroke-width="1.2"/>
<g stroke="#c9b590" stroke-width="2"><path d="M34 203 V216 M56 203 V216 M78 203 V216 M100 203 V216 M122 203 V216"/></g>
<circle cx="78" cy="160" r="24" fill="none" stroke="#fff" stroke-width="3.5"/>
<circle cx="78" cy="160" r="24" fill="none" stroke="#ff8f72" stroke-width="1.8"/>
<g stroke="#ffc2a8" stroke-width="1.2"><path d="M78 136 V184 M54 160 H102 M61 143 L95 177 M95 143 L61 177"/></g>
<g fill="#ffd166"><circle cx="78" cy="136" r="3.2"/><circle cx="102" cy="160" r="3.2"/><circle cx="78" cy="184" r="3.2"/><circle cx="54" cy="160" r="3.2"/><circle cx="95" cy="143" r="3"/><circle cx="61" cy="143" r="3"/><circle cx="95" cy="177" r="3"/><circle cx="61" cy="177" r="3"/></g>
<path d="M68 196 L78 178 L88 196" stroke="#cdb999" stroke-width="3" fill="none"/>
</g>
<!-- palms -->
<g>
<rect x="16" y="150" width="4" height="52" rx="2" fill="#b48d6a"/>
<g fill="#7fc28a"><path d="M18 150 Q2 140 0 156 Q10 152 18 154 Z"/><path d="M18 150 Q34 138 38 154 Q26 150 18 154 Z"/><path d="M18 150 Q10 130 24 132 Q20 144 18 152 Z"/><path d="M18 150 Q30 132 14 128 Q16 142 18 152 Z"/></g>
<rect x="128" y="170" width="4" height="50" rx="2" fill="#b48d6a"/>
<g fill="#88c78a"><path d="M130 170 Q114 162 114 176 Q122 172 130 174 Z"/><path d="M130 170 Q146 160 150 174 Q138 172 130 174 Z"/><path d="M130 170 Q122 150 136 152 Q132 164 130 172 Z"/></g>
</g>
<!-- Venice Beach boardwalk + skate ramp -->
<g>
<path d="M108 222 L176 214 L182 236 L112 242 Z" fill="#e9d9bd" stroke="#fff" stroke-width="1.2"/>
<path d="M150 232 Q158 212 170 232 Z" fill="#c7b299" stroke="#fff" stroke-width="1.5"/>
<circle cx="142" cy="228" r="4" fill="#ff8f72"/>
<rect x="120" y="228" width="14" height="8" rx="2" fill="#8fd0f5"/>
</g>
<!-- Rodeo Drive boutiques -->
<g>
<rect x="186" y="176" width="60" height="40" rx="3" fill="#fff" stroke="#e3d2ea" stroke-width="1.5"/>
<path d="M186 176 L196 166 L236 166 L246 176 Z" fill="#ffd6cc"/>
<rect x="192" y="184" width="14" height="26" rx="2" fill="#bfe4f7"/><rect x="210" y="184" width="14" height="26" rx="2" fill="#ffe2b8"/><rect x="228" y="184" width="12" height="26" rx="2" fill="#d6f0d0"/>
<rect x="190" y="210" width="56" height="4" rx="1" fill="#e1cfe0"/>
</g>
<!-- bushes -->
<g fill="#9ed49a"><circle cx="262" cy="226" r="10"/><circle cx="276" cy="232" r="8"/><circle cx="248" cy="234" r="7"/></g>
<g fill="#88c78a"><circle cx="372" cy="222" r="10"/><circle cx="388" cy="228" r="8"/></g>
<!-- seagulls -->
<g stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"><path d="M214 40 q5 -6 10 0 q5 -6 10 0"/><path d="M246 28 q4 -5 8 0 q4 -5 8 0"/></g>
</svg>
`;

  A['honolulu'] = `
<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="hnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8e2f7"/><stop offset=".55" stop-color="#dff6ff"/><stop offset="1" stop-color="#fff8e8"/></linearGradient>
<linearGradient id="hnSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe0da"/><stop offset="1" stop-color="#3fb8d8"/></linearGradient>
<linearGradient id="hnCrater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9b78f"/><stop offset="1" stop-color="#a08f6f"/></linearGradient>
</defs>
<rect width="400" height="280" fill="url(#hnSky)"/>
<circle cx="56" cy="44" r="26" fill="#ffe08c" opacity=".85"/><circle cx="56" cy="44" r="15" fill="#fff3c8"/>
<!-- rainbow -->
<g fill="none" stroke-width="5" opacity=".6" stroke-linecap="round">
<path d="M210 96 Q292 22 380 96" stroke="#ff8f72"/><path d="M220 100 Q292 34 370 100" stroke="#ffd166"/><path d="M230 104 Q292 46 360 104" stroke="#8fd6a0"/><path d="M240 108 Q292 58 350 108" stroke="#8fcff5"/>
</g>
<g fill="#fff" opacity=".9"><ellipse cx="110" cy="38" rx="26" ry="9"/><ellipse cx="134" cy="32" rx="16" ry="7"/><ellipse cx="300" cy="36" rx="20" ry="7"/></g>
<!-- North Shore wave -->
<g>
<path d="M96 118 Q120 84 168 92 Q186 96 182 112 Q170 104 156 108 Q140 116 132 132 Z" fill="#7fd4ea" stroke="#fff" stroke-width="2"/>
<path d="M150 96 Q170 90 178 102" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>
<g fill="#fff"><circle cx="180" cy="90" r="2.4"/><circle cx="188" cy="96" r="2"/><circle cx="174" cy="84" r="2"/></g>
<ellipse cx="130" cy="128" rx="34" ry="5" fill="#fff" opacity=".65"/>
</g>
<!-- Diamond Head crater -->
<g>
<path d="M262 168 Q288 104 326 92 Q360 86 394 168 Z" fill="url(#hnCrater)"/>
<path d="M300 168 Q318 120 344 112 Q364 116 376 168 Z" fill="#8f7d62" opacity=".55"/>
<path d="M262 168 Q330 156 400 168 L400 200 L252 200 Z" fill="#b9d394"/>
<path d="M286 168 L326 104 L344 118 M352 168 L340 116" stroke="#fff" stroke-width="1.5" fill="none" opacity=".4"/>
</g>
<!-- Pearl Harbor memorial -->
<g>
<rect x="20" y="70" width="8" height="18" fill="#cdbfa8"/><path d="M24 70 V56" stroke="#a8b4c2" stroke-width="2"/><path d="M25 57 L36 60 L25 64 Z" fill="#ff6a4d"/>
<path d="M20 88 Q44 76 70 88 L70 94 L20 94 Z" fill="#ffffff" stroke="#bcd7ea" stroke-width="1.5"/>
<rect x="32" y="94" width="26" height="5" fill="#a9c6da"/>
<path d="M14 102 H76" stroke="#8fd0e8" stroke-width="3" stroke-linecap="round" opacity=".7"/>
</g>
<!-- Aloha Tower -->
<g>
<rect x="40" y="128" width="20" height="70" rx="2" fill="#f6e7cc" stroke="#fff" stroke-width="1.5"/>
<rect x="37" y="120" width="26" height="10" rx="2" fill="#efd9b4" stroke="#fff" stroke-width="1.2"/>
<rect x="44" y="98" width="12" height="24" fill="#f6e7cc" stroke="#fff" stroke-width="1.2"/>
<path d="M42 98 Q50 82 58 98 Z" fill="#63ab6f" stroke="#fff" stroke-width="1.2"/>
<circle cx="50" cy="130" r="5" fill="#fff" stroke="#cdbfa8" stroke-width="1.5"/>
<path d="M50 130 V126 M50 130 L53 132" stroke="#9aa9ba" stroke-width="1.2"/>
<g fill="#fff" opacity=".8"><rect x="45" y="146" width="4" height="7"/><rect x="52" y="146" width="4" height="7"/><rect x="45" y="160" width="4" height="7"/><rect x="52" y="160" width="4" height="7"/><rect x="45" y="174" width="4" height="7"/><rect x="52" y="174" width="4" height="7"/></g>
</g>
<!-- land/sand -->
<path d="M0 196 Q100 186 200 192 T400 190 L400 236 L0 236 Z" fill="#fbeccb"/>
<!-- beach -->
<path d="M0 206 Q110 196 220 202 T400 200 L400 236 L0 236 Z" fill="#fff3d6"/>
<!-- palms -->
<g>
<rect x="86" y="150" width="5" height="62" rx="2" fill="#b48d6a"/>
<g fill="#63ab6f"><path d="M88 150 Q66 138 62 156 Q76 150 88 154 Z"/><path d="M88 150 Q110 136 116 156 Q100 150 88 154 Z"/><path d="M88 150 Q78 126 96 130 Q90 144 88 152 Z"/><path d="M88 150 Q104 128 84 122 Q88 140 88 152 Z"/></g>
<circle cx="84" cy="158" r="4" fill="#8a5a3c"/><circle cx="94" cy="158" r="4" fill="#8a5a3c"/>
<rect x="180" y="160" width="5" height="52" rx="2" fill="#b48d6a"/>
<g fill="#7fc28a"><path d="M182 160 Q162 148 158 164 Q170 160 182 164 Z"/><path d="M182 160 Q202 146 208 164 Q194 160 182 164 Z"/><path d="M182 160 Q174 138 190 140 Q186 154 182 162 Z"/><path d="M182 160 Q198 140 178 134 Q182 150 182 162 Z"/></g>
</g>
<!-- surfboard -->
<g>
<path d="M118 214 Q112 186 124 168 Q136 186 130 214 Z" fill="#ffcf5c" stroke="#fff" stroke-width="1.5"/>
<path d="M123 172 L125 214" stroke="#ff8f72" stroke-width="3"/>
</g>
<!-- sea -->
<path d="M0 234 L400 234 L400 280 L0 280 Z" fill="url(#hnSea)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6" fill="none"><path d="M20 246 q9 -4 18 0 t18 0"/><path d="M84 258 q9 -4 18 0 t18 0"/><path d="M168 244 q9 -4 18 0 t18 0"/><path d="M250 260 q9 -4 18 0 t18 0"/><path d="M310 246 q9 -4 18 0 t18 0"/></g>
<!-- outrigger canoe -->
<g>
<path d="M196 250 Q222 264 250 250 Q244 256 222 256 Q202 256 196 250 Z" fill="#f6e7cc" stroke="#fff" stroke-width="1.5"/>
<path d="M210 258 L230 258" stroke="#b48d6a" stroke-width="2.5"/>
<path d="M212 248 V240 M232 248 V240" stroke="#b48d6a" stroke-width="2"/>
<path d="M204 250 Q222 242 242 250" stroke="#ff8f72" stroke-width="2" fill="none"/>
</g>
<!-- Hanauma Bay snorkel fish -->
<g>
<path d="M336 246 Q356 226 382 236 Q372 252 344 252 Z" fill="#7fd4ea" opacity=".75"/>
<g fill="#ff8f72"><path d="M352 240 q6 -5 12 0 q-6 5 -12 0 z"/><path d="M372 248 q5 -4 10 0 q-5 4 -10 0 z"/></g>
<g fill="#ffd166"><circle cx="366" cy="236" r="2.4"/><circle cx="350" cy="250" r="2"/></g>
</g>
<!-- flowers -->
<g><circle cx="28" cy="226" r="5" fill="#ff8f72"/><circle cx="36" cy="232" r="4" fill="#ffd166"/><circle cx="20" cy="234" r="4" fill="#fff"/></g>
</svg>
`;

  A['paris'] = `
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
<path d="M0 232 C70 212 110 226 160 196 C204 170 244 196 300 182 C344 170 372 156 400 152 L400 184 C368 190 340 200 304 210 C244 228 206 202 168 226 C120 256 70 250 0 264 Z" fill="url(#parRiver)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".65" fill="none"><path d="M70 232 q9 -4 18 0 t18 0"/><path d="M220 200 q9 -4 18 0 t18 0"/><path d="M330 184 q9 -4 18 0 t18 0"/></g>
<g><path d="M160 222 q20 10 40 0 l-4 8 h-32 z" fill="#fff" stroke="#9fc9e2" stroke-width="1.4"/><rect x="172" y="214" width="16" height="8" rx="2" fill="#ffe0a8"/><circle cx="180" cy="211" r="2.6" fill="#ff9a6b"/></g>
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
<g>
<rect x="44" y="70" width="40" height="28" rx="2" fill="#f0dcc2"/>
<path d="M42 70 L86 70 L82 62 L46 62 Z" fill="#e3caa8"/>
<path d="M56 98 L56 82 Q64 74 72 82 L72 98 Z" fill="#d9bfa0"/>
<path d="M48 78 h8 M72 78 h8" stroke="#ffcf5c" stroke-width="2"/>
</g>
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
<g>
<rect x="222" y="112" width="62" height="22" fill="#f3e4d0" stroke="#e0cdb3" stroke-width="1.4"/>
<path d="M220 112 L286 112 L281 104 L225 104 Z" fill="#c9bfd9"/>
<g fill="#d9c9b4"><rect x="228" y="116" width="4" height="14"/><rect x="238" y="116" width="4" height="14"/><rect x="264" y="116" width="4" height="14"/><rect x="274" y="116" width="4" height="14"/></g>
<path d="M244 136 L258 136 L254 116 L248 116 Z" fill="#bfe6f7" opacity=".9"/>
<path d="M244 136 L258 136 L254 116 L248 116 Z" fill="none" stroke="#a6d4ea" stroke-width="1.3"/>
</g>
<g>
<rect x="150" y="128" width="50" height="24" rx="2" fill="#f6e9d9" stroke="#e0cdb3" stroke-width="1.4"/>
<path d="M148 128 Q175 112 202 128 L198 121 L152 121 Z" fill="#bfd4e8"/>
<circle cx="175" cy="138" r="6" fill="#fff" stroke="#d9c2a2" stroke-width="1.6"/>
<path d="M175 138 V134 M175 138 L178 140" stroke="#9c8a75" stroke-width="1.2"/>
</g>
<g>
<rect x="292" y="164" width="16" height="42" fill="#e6d6c6"/><rect x="318" y="164" width="16" height="42" fill="#e6d6c6"/>
<rect x="308" y="178" width="10" height="28" fill="#e6d6c6"/>
<path d="M292 164 L300 148 L308 164 Z M318 164 L326 148 L334 164 Z" fill="#c8b6a6"/>
<circle cx="312" cy="186" r="5" fill="#ffd166" opacity=".8"/>
<path d="M308 178 L308 158" stroke="#b8a696" stroke-width="2"/>
<path d="M318 206 L318 192 Q324 186 330 192 L330 206 Z" fill="#cdbba9"/>
<path d="M288 206 h64" stroke="#cdbba9" stroke-width="2.4" stroke-linecap="round"/>
</g>
<g>
<circle cx="128" cy="176" r="9" fill="#a9d3a0"/><rect x="126" y="182" width="3" height="10" fill="#b48d6a"/>
<circle cx="276" cy="152" r="8" fill="#a9d3a0"/><rect x="274.5" y="158" width="3" height="10" fill="#b48d6a"/>
<circle cx="36" cy="196" r="9" fill="#a9d3a0"/><rect x="34" y="202" width="3" height="10" fill="#b48d6a"/>
<path d="M350 214 v-22" stroke="#8f7a68" stroke-width="2"/><circle cx="350" cy="190" r="4" fill="#ffe08c"/>
</g>
</svg>
`;

  A['tokyo'] = `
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
<path d="M214 250 C260 228 320 232 400 196 L400 280 L180 280 Z" fill="url(#tkySea)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6" fill="none"><path d="M256 252 q9 -4 18 0 t18 0"/><path d="M322 236 q9 -4 18 0 t18 0"/></g>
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
<g>
<path d="M236 122 Q262 104 288 122 L282 114 L242 114 Z" fill="#6aa7a0"/>
<rect x="244" y="122" width="36" height="22" fill="#ff8f72"/>
<rect x="250" y="126" width="8" height="18" fill="#fff2e6"/><rect x="266" y="126" width="8" height="18" fill="#fff2e6"/>
<path d="M238 144 L286 144 L280 152 L244 152 Z" fill="#5b938d"/>
<rect x="257" y="130" width="10" height="14" rx="4" fill="#ff5a3c"/><rect x="259" y="133" width="6" height="8" rx="2" fill="#ffd166"/>
<g>
<rect x="292" y="108" width="16" height="10" fill="#ff8f72"/><path d="M288 108 L312 108 L308 100 L292 100 Z" fill="#6aa7a0"/>
<rect x="291" y="118" width="14" height="10" fill="#ff8f72"/><path d="M287 118 L309 118 L305 110 L291 110 Z" fill="#6aa7a0"/>
<rect x="291" y="128" width="14" height="10" fill="#ff8f72"/><path d="M287 128 L309 128 L305 120 L291 120 Z" fill="#6aa7a0"/>
<rect x="292" y="138" width="12" height="16" fill="#ff8f72"/><path d="M288 138 L308 138 L304 130 L292 130 Z" fill="#6aa7a0"/>
<path d="M298 100 L298 88" stroke="#ffd166" stroke-width="2"/>
</g>
</g>
<g>
<path d="M182 88 L172 192 L164 192 L177 88 Z" fill="url(#tkyR)"/>
<path d="M182 88 L192 192 L200 192 L187 88 Z" fill="url(#tkyR)"/>
<g stroke="#fff" stroke-width="1.2" opacity=".6"><path d="M175 168h14M174 148h16M176 128h12M178 108h8"/></g>
<rect x="174" y="136" width="16" height="8" rx="2" fill="#fff7ec"/>
<path d="M182 88 L182 62" stroke="#ff6a4d" stroke-width="2.6" stroke-linecap="round"/>
<circle cx="182" cy="60" r="2.4" fill="#ffd166"/>
<path d="M164 192 L172 192 L168 204 L160 204 Z M200 192 L192 192 L196 204 L204 204 Z" fill="#e85b42"/>
</g>
<g>
<circle cx="102" cy="166" r="20" fill="#a9dba4"/><circle cx="124" cy="158" r="18" fill="#95cf95"/><circle cx="140" cy="172" r="14" fill="#86c389"/>
<path d="M102 176 L120 176 L120 196 L102 196 Z" fill="#bfe8bf" opacity=".5"/>
<rect x="100" y="176" width="4" height="22" fill="#ff6a4d"/><rect x="118" y="176" width="4" height="22" fill="#ff6a4d"/>
<path d="M96 174 L126 174 L123 180 L99 180 Z" fill="#ff6a4d"/><path d="M98 168 L124 168 L124 173 L98 173 Z" fill="#ff7c5f"/>
</g>
<g>
<rect x="28" y="188" width="20" height="34" rx="3" fill="#d9e9f7"/><rect x="52" y="178" width="16" height="44" rx="3" fill="#ffd9c9"/>
<rect x="72" y="196" width="18" height="28" rx="3" fill="#e2f0e2"/>
<rect x="56" y="182" width="8" height="8" rx="1.5" fill="#ff8f72"/><rect x="34" y="194" width="10" height="8" rx="1.5" fill="#8fc8ee"/>
<path d="M20 224 L104 224 L112 250 L14 250 Z" fill="#b9c6d3"/>
<g stroke="#fff" stroke-width="3" opacity=".9"><path d="M42 224 L34 250M60 224 L56 250M78 224 L82 250M96 224 L106 250"/><path d="M30 236h72"/></g>
</g>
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
<circle cx="300" cy="214" r="17" fill="none" stroke="#ffb27d" stroke-width="2.2"/>
<g stroke="#ffc79c" stroke-width="1.3"><path d="M300 197v34M283 214h34M288 202l24 24M312 202l-24 24"/></g>
<g fill="#8fd0f5"><circle cx="300" cy="197" r="2.6"/><circle cx="300" cy="231" r="2.6"/><circle cx="283" cy="214" r="2.6"/><circle cx="317" cy="214" r="2.6"/></g>
</svg>
`;

  A['bangkok'] = `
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
<path d="M150 0 C154 56 122 96 120 140 C118 190 152 222 176 280 L226 280 C204 224 178 194 174 144 C170 98 190 58 196 0 Z" fill="url(#bkkRiver)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6" fill="none"><path d="M136 108 q7 -3 14 0 t14 0"/><path d="M140 186 q7 -3 14 0 t14 0"/><path d="M180 250 q7 -3 14 0 t14 0"/></g>
<path d="M150 118 l20 8 l-4 6 l-18 -6 z" fill="#fff3e2"/><path d="M146 124 l22 8 l-3 4 l-20 -7 z" fill="#ff9a6b"/>
<g>
<path d="M92 160 L130 160 L122 128 L100 128 Z" fill="#fff1dc"/>
<path d="M100 128 L104 84 L112 62 L120 84 L122 128 Z" fill="#fff7e8"/>
<g stroke="#ffb38a" stroke-width="2"><path d="M104 122h16M104 112h15M105 102h13M106 92h11M108 82h7"/></g>
<g fill="#8fd0d8"><rect x="102" y="116" width="3" height="6"/><rect x="109" y="112" width="3" height="6"/><rect x="116" y="118" width="3" height="6"/></g>
<path d="M112 62 L112 48" stroke="#ffb703" stroke-width="2.4" stroke-linecap="round"/><circle cx="112" cy="46" r="2.6" fill="#ffd166"/>
<rect x="86" y="160" width="50" height="4" rx="2" fill="#e8c9a2"/>
<path d="M94 164 L90 176 M120 164 L124 176" stroke="#d9b58a" stroke-width="2"/>
</g>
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
<g>
<path d="M138 86 Q158 62 178 84 Z" fill="#ffd166"/>
<path d="M148 84 L152 56 L158 48 L164 56 L168 84 Z" fill="url(#bkkGold)"/>
<circle cx="158" cy="46" r="2.6" fill="#ffd166"/>
<rect x="136" y="84" width="44" height="16" rx="3" fill="#fff3e2" stroke="#e8b87a" stroke-width="1.4"/>
<path d="M134 84 L182 84 L176 74 L140 74 Z" fill="#ff9a6b"/>
<rect x="142" y="87" width="9" height="9" rx="1.5" fill="#ff8f72"/><rect x="155" y="87" width="9" height="9" rx="1.5" fill="#ffd166"/><rect x="168" y="87" width="9" height="9" rx="1.5" fill="#8fd0b0"/>
</g>
<g>
<rect x="118" y="182" width="5" height="26" fill="#e85b42"/><rect x="152" y="182" width="5" height="26" fill="#e85b42"/>
<path d="M110 180 L165 180 L160 168 L115 168 Z" fill="#e85b42"/>
<path d="M108 168 L167 168 L162 160 L113 160 Z" fill="#ffb703"/>
<rect x="130" y="170" width="15" height="8" rx="2" fill="#ffd166"/>
<circle cx="120" cy="190" r="3.4" fill="#ff5a3c"/><circle cx="155" cy="190" r="3.4" fill="#ff5a3c"/>
<rect x="118" y="206" width="42" height="14" rx="2" fill="#fff1dc" stroke="#e8b87a" stroke-width="1.2"/>
</g>
<g>
<rect x="182" y="196" width="44" height="36" rx="4" fill="#e4f2fb" stroke="#9fc8e6" stroke-width="1.5"/>
<rect x="188" y="202" width="10" height="14" rx="1.5" fill="#8fc8ee"/><rect x="200" y="202" width="10" height="14" rx="1.5" fill="#bfe6f2"/><rect x="212" y="202" width="8" height="14" rx="1.5" fill="#8fc8ee"/>
<rect x="190" y="222" width="28" height="6" rx="3" fill="#bfe6f2"/>
<path d="M188 236 q6 -10 12 0 q6 -10 12 0" stroke="#fff" stroke-width="2" fill="none"/>
<circle cx="200" cy="192" r="3" fill="#ffd166"/><circle cx="210" cy="192" r="3" fill="#8fd0b0"/>
</g>
<g>
<circle cx="300" cy="70" r="17" fill="#a9dba4"/><circle cx="330" cy="62" r="15" fill="#93cf93"/>
<rect x="288" y="76" width="24" height="16" rx="2" fill="#fff3e2" stroke="#e8b87a" stroke-width="1.2"/>
<path d="M285 76 L315 76 L311 66 L289 66 Z" fill="#ff9a6b"/>
<rect x="314" y="72" width="22" height="18" rx="2" fill="#fff3e2" stroke="#e8b87a" stroke-width="1.2"/>
<path d="M311 72 L339 72 L335 62 L315 62 Z" fill="#ffd166"/>
<rect x="292" y="80" width="6" height="6" fill="#ff8f72"/><rect x="302" y="80" width="6" height="6" fill="#8fd0b0"/><rect x="318" y="78" width="6" height="6" fill="#ff8f72"/><rect x="326" y="78" width="6" height="6" fill="#8fd0f5"/>
</g>
<g>
<rect x="270" y="222" width="24" height="10" rx="4" fill="#ffd166"/>
<path d="M268 228 Q282 212 296 222 L298 230 L268 230 Z" fill="#3f8fd0"/>
<circle cx="275" cy="234" r="3.4" fill="#5a6b7a"/><circle cx="290" cy="234" r="3.4" fill="#5a6b7a"/>
<rect x="282" y="214" width="8" height="5" rx="2" fill="#ff8f72"/>
</g>
<g><circle cx="176" cy="176" r="7" fill="#9ed49a"/><circle cx="258" cy="140" r="8" fill="#9ed49a"/><circle cx="360" cy="150" r="9" fill="#9ed49a"/><circle cx="374" cy="162" r="6" fill="#88c78a"/></g>
</svg>
`;

  A['osaka'] = `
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
<path d="M276 146 Q320 128 372 140 L400 150 L400 186 L270 186 Z" fill="#d5ecc9"/>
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
<g>
<rect x="144" y="62" width="14" height="58" rx="2" fill="url(#oskW)"/>
<rect x="163" y="62" width="14" height="58" rx="2" fill="url(#oskW)"/>
<ellipse cx="160.5" cy="60" rx="21" ry="9" fill="#d3e8fc" stroke="#fff" stroke-width="2"/>
<ellipse cx="160.5" cy="58" rx="11" ry="4" fill="#fff" opacity=".8"/>
<g stroke="#fff" stroke-width="1" opacity=".7"><path d="M147 72h8M147 82h8M147 92h8M147 102h8M166 72h8M166 82h8M166 92h8M166 102h8"/></g>
</g>
<g>
<circle cx="46" cy="58" r="23" fill="#fff6ec" stroke="#ffb27d" stroke-width="2.5"/>
<g stroke="#ffc79c" stroke-width="1.6"><path d="M46 35v46M23 58h46M30 42l32 32M62 42L30 74"/></g>
<g fill="#ff8f72"><circle cx="46" cy="35" r="3.2"/><circle cx="46" cy="81" r="3.2"/><circle cx="23" cy="58" r="3.2"/><circle cx="69" cy="58" r="3.2"/><circle cx="30" cy="42" r="3"/><circle cx="62" cy="74" r="3"/><circle cx="62" cy="42" r="3" fill="#ffd166"/><circle cx="30" cy="74" r="3" fill="#8fd0f5"/></g>
<path d="M38 82 L44 100 L48 100 L48 82 Z" fill="#d9a37a"/><path d="M54 82 L48 100 L44 100 L44 82 Z" fill="#d9a37a"/>
<circle cx="78" cy="94" r="10" fill="#bfe4f7" stroke="#fff" stroke-width="2"/>
<path d="M78 84 Q70 94 78 104 M78 84 Q86 94 78 104 M69 94h18" stroke="#7fb8dc" stroke-width="1.3" fill="none"/>
</g>
<path d="M136 166 C190 152 250 172 400 150 L400 180 C300 196 220 178 140 188 Z" fill="url(#oskSea)"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6" fill="none"><path d="M170 172 q9 -4 18 0 t18 0"/><path d="M246 174 q9 -4 18 0 t18 0"/><path d="M316 164 q9 -4 18 0 t18 0"/></g>
<g>
<rect x="196" y="132" width="42" height="26" rx="5" fill="#ff6a4d" stroke="#fff" stroke-width="2"/>
<circle cx="210" cy="141" r="4.2" fill="#fff"/><path d="M210 146 l7 6 l-3 1 l-5 -5 l-5 5 l-3 -1 z" fill="#fff"/>
<rect x="222" y="137" width="11" height="4" rx="1.5" fill="#fff" opacity=".85"/><rect x="222" y="146" width="11" height="4" rx="1.5" fill="#fff" opacity=".85"/>
<path d="M198 158 L236 158 L230 166 L204 166 Z" fill="#ffd166"/>
<ellipse cx="286" cy="170" rx="16" ry="5" fill="#fff" opacity=".9"/><rect x="284" y="160" width="4" height="10" fill="#e86a52"/><path d="M288 160 l10 -4 v5 z" fill="#fff"/>
</g>
<g>
<rect x="228" y="188" width="44" height="20" rx="3" fill="#fff7ec" stroke="#ffc98a" stroke-width="1.5"/>
<path d="M226 188 L272 188 L266 178 L232 178 Z" fill="#ffb27d"/>
<rect x="234" y="192" width="9" height="8" rx="1.5" fill="#ff8f72"/><rect x="247" y="192" width="9" height="8" rx="1.5" fill="#ffd166"/><rect x="260" y="192" width="9" height="8" rx="1.5" fill="#8fd0b0"/>
</g>
<g>
<path d="M117 206 L131 206 L127 144 L121 144 Z" fill="url(#oskT)"/>
<g stroke="#fff" stroke-width="1.4" opacity=".75"><path d="M118 196h12M119 184h10M120 172h9M121 160h7M122 150h5"/></g>
<circle cx="124" cy="142" r="5" fill="#fff7ec" stroke="#ff6a4d" stroke-width="2"/>
<path d="M124 137 L124 121" stroke="#ff6a4d" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="124" cy="119" r="2.2" fill="#ffd166"/>
<rect x="117" y="200" width="14" height="5" rx="1.5" fill="#e85b42"/>
<rect x="96" y="188" width="14" height="18" rx="2" fill="#ffe3d0"/><rect x="138" y="192" width="16" height="14" rx="2" fill="#e0f0fa"/>
</g>
<g><circle cx="284" cy="152" r="9" fill="#9ed49a"/><circle cx="298" cy="156" r="7" fill="#88c78a"/><circle cx="360" cy="162" r="8" fill="#9ed49a"/><circle cx="386" cy="144" r="6" fill="#88c78a"/><rect x="282" y="160" width="3" height="8" fill="#b48d6a"/></g>
</svg>
`;

  window.DEPARTYO_MAP_ART = A;
})();
