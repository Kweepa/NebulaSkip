# Memory map

## 130XE layout (current Atari build)

Everything below this section is the old C64 map and is stale. The Atari build
targets the 130XE: PORTB (`$D301`) bit 4 maps one 16K bank over `$4000-$7FFF`
for the CPU only, and bit 5 stays 1 so ANTIC always reads main RAM there.
Source of truth: `src/mem.asm`, `src/nebula.asm`, `tools/mkatr.py`.

| PORTB | Meaning |
| :--- | :--- |
| `$FE` (`PORTB_MAIN`) | OS off, window shows main RAM. Boot, disk-sector copy to main, and every screen leaf. |
| `$E2` (`PORTB_PLAY`) | OS off, bank 0 over `$4000-$7FFF`. The state for all of play. |
| `$FF` | OS ROM on. Only during SIOV. Hides `$C000-$CFFF` and `$D800-$FFFF`. |

`portb_cur` (`$056A`) holds the value play wants outside a leaf. The screen
leaves (`draw_line`, `plot_pixel`, `clear_draw`, `init_vic`, LoadPrg's context
save) switch to `$FE` for the write and restore `portb_cur`. Code that works in
segment E holds `portb_cur` at `$FE` for its whole stretch (`e_enter` /
`e_leave` in `a8stamp.asm`), so the leaves return to main RAM there.

### Main RAM

| Range | Use |
| :--- | :--- |
| `$0900-$358D` | GAME segment A (boot loads it as `GAME`; contains LoadPrg, so `start` can load B/C/D/E). Also the segment E gateway, item per-slot tables, fx |
| `$4000-$4FFF`, `$5000-$5FFF` | Bitmaps A and B, 4K each (128 rows x 32 B). Under the bank window. |
| `$6000-$7984` | GAME segment E (`GAMEE`, `sege.asm`): stamps and their sprites, item / door mesh blobs, terminal / ship chart / rig scan screens and their text. Under the bank window, visible only with `$FE`. |
| `$8000-$B479` | GAME segment B (`GAMEB`): hud, world, enemy, cheats (NMI half), loader, terminal (resident half), tabs, reboot |
| `$BC00-$BDFF` | OS page 2/3 snapshot (`A8_OSPAGE`) |
| `$BE00-$BFFF` | SIO sector/directory buffer, sprite buffers |
| `$C000-$CDA9` | GAME segment C (`GAMEC`): cube. Never runs with the OS on. |
| `$D800-$DFFF` | Play BSS, `ALOGHI`, `LOGTAB` (RAM under the OS) |
| `$E000-$EE94` | GAME segment D (`GAMED`): door, mesh |
| `$EF40-$EFD1` | `GAME_DL_STAGE`: the menu stages the game display list here |
| `$F000-$FFFF` | `sqt` tables, UI charset, sin/invz/alog LUTs, line and sound tables |

Segment A/B/C/D/E slack is printed by `build-report.json` (`game.segments`); ACME
`!error`s in `nebula.asm` / `sege.asm` stop the build when a segment overflows.
After the 2026-11-13 pass: A 2674 B spare, B 1926, C 598, D 171, E 1659, zone 903.
2026-11-16, with the ambient tune player in A (`ambient.asm`, 553 B with vibrato, glide and hold; VBI code, so it
has to stay in A): A 962, B 1642, C 571, D 150, E 1607, zone 905. The tune itself is in
the packed map (bank-0 heap): length word + tune bytes between the columns and the text
blob, `map_tune` (`$0518`) set by `bind_map`. The VBI reads it by mapping `PORTB_PLAY`
for the one byte and restoring the PORTB value it found.

### Segment E (`$6000-$7FFF`, main RAM under the window)

`$7E50-$7FFF` (`E_PROP`, 432 B) holds the meshes of the map's own props: up to four items flagged
"Per map" in the editor. `tools/mkreloc.py` packs them into each map's prefix as copy records
(`genitems.prop_records`) and `prop_stub` in `src/overlay.asm` writes them at every level load, along
with slots `ITEM_MAP_BASE..+3` of the item tables. Code and text in E must end by `$7E50`.

Assembled on its own from `src/sege.asm` after GAME, like the QSAVE overlay
(`tools/genesyms.py` exports every `game.lbl` symbol the E tree does not define
into `esyms.asm`; labels land in `gamee.lbl`, so they do not collide with the
bank-0 zone at the same addresses). `load_game_segments` loads it with B/C/D.
GAME reaches it through the jmp table at `SEG_E_BASE` (`E_STAMP_VIEW`,
`E_TERMINAL`, `E_ITEM_SLOT` in `mem.asm`) between `e_enter` and `e_leave`.

**Rules:** no map accessors (`+lda_mx` ...) in E: their patch sites are
rewritten at `PORTB_PLAY` and would land in bank 0, and the map is not visible
from E anyway, so the caller reads map columns first (`rig_poll` copies the
bounty name and value to `rig_name` / `rig_bty`; `fill_door_type_verts` calls
`fill_door_origin` before `e_enter`). No calls from E into the bank-0 code
zone. Never from NMI. Item and door meshes stay inside the bracket from
`E_ITEM_SLOT` through `stroke_mesh`, because the mesh pointers point into E.

### Bank 0 (CPU view with `PORTB_PLAY`)

| Range | Use |
| :--- | :--- |
| `$4000-$5DFF` | Heap (`DYN_BASE`..`HEAP_LIM`), 7680 B: packed map + prefix, then up to two fused enemy banks, relocated as before. Check `tools/checkheap.py` for the tightest map. |
| `$5E00-$67B8` | Code zone (`CODE0_BASE`..`CODE0_END`=`STATIC_BASE`, 3392 B, 903 B spare): pistol, process, elevator, cheats_apply, rig_poll. Main-loop-only code: runs with `PORTB_PLAY`, no trampolines. |
| `$6B40-$78FF` | `STATIC_BASE` / `CUT_BASE`: empty (3520 B) except while a map-arrival cutscene plays: `cut_arrive` (loader.asm) loads disk file `CUT<letter>` here (`src/a8cutscene.asm` code ~830 B + that map's baked data from `tools/gencutscene.py`), runs it from `enter_card`, and the next load ignores it. The sprites and terminal tables moved to segment E. |
| `$7900-$7F7D` | `QS_OVL`: QSAVE overlay (code 1661 B, 131 spare), called in place. Its one-record buffer `QS_BUF` is `$7600-$78FF`, the top of the cutscene block. |

**Code-zone rules:** nothing in the zone may be called from the NMI/DLI/VBI path,
run while `PORTB=$FF` (OS on), run inside a screen leaf (`$FE`), or be needed
before boot has written `BANK0`. Calling a leaf from the zone is fine (leaves
restore `portb_cur`). Data cells inside zone code persist across a reboot.

### Bank 1 (`PORTB_BANK1` $E6)

| Range | Use |
| :--- | :--- |
| `$4000-$453F` | `TAB_STAGE`: LUT source copied into `$D800+`/`$F000+` at every GAME start |

Boot writes bank 1 (`BANK1`) and bank 0 (`BANK0`) once; the menu and a reboot
do not touch banks, so they survive. Bank 2
(`PORTB_BANK2` $EA) holds the saved state of each map, `$4000 + slot * $300`, slot 0-15 = map 1-16,
slot 16 = the last quickload (`a8qsave.asm`; `bk_sector` in `loader.asm` is the only code that maps it).
Bank 3 is unused. Disk files: `GAME`
(A), `GAMEB`, `GAMEC`, `GAMED`, `GAMEE`, `BANK1`, `BANK0`, `MENU`, maps, enemy banks.

---

# Old C64 memory map (stale)

CPU space (`$0000–$BFFF`) is boot, GAME, and the downward heap. VIC bank 3 (`$C000–$FFFF`) is screens, charsets, sprites, LUTs, and play scratch. Source of truth for abs addresses is [`src/mem.asm`](src/mem.asm); zero page is [`src/zp.asm`](src/zp.asm); map SoA pointers are [`src/map_bss.asm`](src/map_bss.asm). GAME module bounds below are from `game.lbl` (KERNAL assemble). Accessing `$D000–$FFFF` as RAM requires `$01` to unmap I/O and the KERNAL. Colour RAM (`$D800`) is the I/O overlay of charset A bottom.

`build.bat` regenerates `memory-report.json` / `memory-report-krill.json` and
`heap-report.json` / `heap-report-krill.json`. Those reports and the build's
1 KiB minimum-slack gate are authoritative; the tables below describe the
latest checked build.

The playable disks are [`doom64.d64`](doom64.d64) (KERNAL `$FFD5`, VICE virtual 1541) and [`doom64-krill.d64`](doom64-krill.d64) (`loadraw`, true drive emulation / real 1541). Both KERNAL-load a split koala cover (`splashc` colour/matrix first, then `splash` bitmap) in VIC bank 1. The Krill disk then installs the resident at `$EE08` before `menu`. The cover uses the menu’s matrix/bitmap (`$5C00` / `$6000`); splashc stages at `$4000` so `MENU` can grow past `$4000` without flashing the picture. `run_menu` switches to hires and wipes it. After the menu, boot stages `tab` into charset tails, then `fnt` / `scr` / `sqt` / `game`.

Caps used by the mesh path: **16 verts**, **32 edges**, **6 unique world X** and **6 unique world Z** (rooms still cook at 4 unique).

## `$0000`–`$BFFF` — CPU, GAME, heap

`$D018` / charsets / LUTs are the bank-3 section below. Heap grows **down** from `$C000`; `heap_alloc` fails when the new top `<= end_game`.

| Address | Size | Use |
| :--- | ---: | :--- |
| `$0000`–`$0001` | 2 | Processor port (`$01` = `BANK_RAM` / `BANK_IO` / `BANK_LOADER`) |
| `$0002`–`$00FF` | 254 | Zero page — [`src/zp.asm`](src/zp.asm) |
| `$0100`–`$01FF` | 256 | Stack |
| `$0200`–`$03FF` | 512 | Mostly free. `MAP_SMC_HI` `$02` is a GAME operand sentinel, not occupancy. Live KERNAL shadows: `$02A1` (CIA2 ICR), `$02A6` (PAL/NTSC), `$0314`/`$0318` (IRQ/NMI vectors, also `$FFFA`) |
| `$0400`–`$050D` | 270 | Map header + SoA pointers (`map_bss.asm`; `bind_map`). `$0417` unused. `$050E`–`$0523` free |
| `$0524`–`$06D4` | 433 | Play BSS (enemy/pose pointers, streamed-SFX state; `$056A`–`$06D4` free) |
| `$06D5`–`$0700` | 44 | PAL hue tables (`a8_pal_hue`, `a8_hue_lo`), then boot scratch (`$06F0`+) |
| `$0701`–`$077F` | 127 | Boot-loaded immutable enemy metadata (`enemydata.prg`) |
| `$0780`–`$079E` | 31 | Knockback and damage source (`kb_dp`..`dmg_sz`); free from there to `$084F` |
| `$0850`–`$085F` | 16 | Streamed AI entry pointers and fused-bank base pointers (6 types each) |
| `$0860`–`$0876` | 23 | Custom-skeleton BSS and quick-save latches |
| `$0877`–`$08F8` | 130 | Free during play |
| `$08F9`–`$08FB` | 3 | `REBOOT_STUB` (`JMP reboot_game`) |
| `$08FC` | 1 | `level_num` |
| `$08FD`–`$08FF` | 3 | `effects_vol` / `game_complete` / `difficulty` (survive GAME load) |
| `$0900`–`$9711` | 36370 | GAME (`end_game` `$9712`). Menu overlay lived here first |
| `$9712`–`$BFFF` | 10478 | Heap (map plus at most two fused AI/pose/SFX banks). Krill GAME is 26 B shorter |

### Play BSS and streamed-bank pointers `$0524+`

| Address | Size | Label |
| :--- | ---: | :--- |
| `$0524`–`$053B` | 24 | `enemy_gx/gy/gz` lo/hi (`ENEMY_PTR_N`=4) |
| `$053C`–`$0553` | 24 | `box_vis_edges` |
| `$0554`–`$055B` | 8 | `pose_map_lo` / `pose_map_hi` |
| `$055C`–`$0563` | 8 | `enemy_sfx_evt_lo` / `enemy_sfx_evt_hi` (streamed clip-SFX event pointers) |
| `$0564`–`$0567` | 4 | `en_sfx_old` / `en_sfx_new` / `en_sfx_n` / `en_sfx_armed` (clip-SFX animation scratch/latch) |
| `$0568`–`$0569` | 2 | `enter_wait_l` / `enter_wait_h` |
| `$056A`–`$06D4` | 363 | `play_bss_free` — unused (up to `a8_pal_hue`) |
| `$06D5`–`$0700` | 44 | `a8_pal_hue` / `a8_hue_lo` PAL tables (must stay below `$06F0`), then boot scratch |
| `$0701`–`$077F` | 127 | immutable enemy metadata (`ENEMY_DATA_BASE`..`ENEMY_DATA_LIMIT`) |
| `$0780`–`$079E` | 31 | Knockback and damage source (`kb_dp`..`dmg_sz`); free from there to `$084F` |
| `$0850`–`$085F` | 16 | streamed AI entry and fused-bank pointers (`AI_ENTRY_*`, `AI_BANK_*`) |
| `$0860`–`$0870` | 17 | custom-skeleton BSS (`skel_nv`, `skel_ne`, `skel_base_*`, `skel_mul_n`) |
| `$0871`–`$0876` | 6 | quick-save latches (`in_qsave` … `ut_end`) |

### GAME `$0900`–`end_game`

Assembled in `!source` order from [`src/nebula.asm`](src/nebula.asm). Bounds
are the zero-byte `mod_*` labels emitted before each source. Krill vs KERNAL
only changes `LoadPrg` inside `loader.asm` (26 B).

| Address | Size | File | Notes |
| :--- | ---: | :--- | :--- |
| `$0900`–`$09CB` | 204 | `nebula.asm` | `start` / `main` |
| `$09CC`–`$0B87` | 444 | `vic.asm` | VIC init, charset clear, `$d018` |
| `$0B88`–`$0EF1` | 874 | `irq.asm` | raster chain, keys |
| `$0EF2`–`$0FCB` | 218 | `profil.asm` | CIA2 cascade (buckets if `PROFILE`) |
| `$0FCC`–`$13D0` | 1029 | `hud.asm` | HUD + pickup strings |
| `$13D1`–`$19D7` | 1543 | `math.asm` | smul / log / persp / `ATAN32` / rnd |
| `$19D8`–`$1CA9` | 722 | `util.asm` | AABB / line-box |
| `$1CAA`–`$26A8` | 2559 | `line.asm` | Bresenham setup + generated unrolled bodies |
| `$26A9`–`$28C8` | 544 | `fx.asm` | explosion particles |
| `$28C9`–`$2EE2` | 1562 | `rocket.asm` | |
| `$2EE3`–`$3138` | 598 | (removed) | old spit module; not in the current link |
| `$3139`–`$3376` | 574 | `playsound.asm` | SID mixer |
| `$3377`–`$377A` | 1028 | `pcsounds.asm` | resident PC-speaker envelopes/tables |
| `$377B`–`$387A` | 256 | `pcsfreq.asm` | Fn hi LUT (256) |
| `$387B`–`$404A` | 2000 | `weapon.asm` | |
| `$404B`–`$45FA` | 1456 | `weapon_spr.asm` | packed pistol, flash and crosshair rects |
| `$45FB`–`$462E` | 52 | `splat_spr.asm` | |
| `$462F`–`$4676` | 72 | `enemy_muzzle.asm` | |
| `$4677`–`$47BC` | 326 | `process.asm` | door/elev process SoA |
| `$47BD`–`$4998` | 476 | `elevator.asm` | |
| `$4999`–`$4B9B` | 515 | `door.asm` | |
| `$4B9C`–`$5CC7` | 4396 | `world.asm` | move, collision, pickups, triggers |
| `$5CC8`–`$609D` | 982 | `item_mesh.asm` | boost pack / door meshes |
| `$609E`–`$6D27` | 3210 | `mesh.asm` | rooms, slopes, world stroke |
| `$6D28`–`$7F2B` | 4612 | `cube.asm` | enemy xform / project / clip / draw |
| `$7F2C`–`$8F28` | 4093 | `enemy.asm` | resident AI core, hitscan, damage |
| `$8F29`–`$9711` | 2025 | `loader.asm` | disk/map load and fused AI/pose/SFX bank relocation |

Largest slices: `cube` 4612, `world` 4396, `enemy` 4093, `mesh` 3210,
`line` 2559, `loader` 2025, `weapon` 2000, `rocket` 1562,
`math` 1543, and `weapon_spr` 1456.

Macros-only (no bytes): `mem.asm`, `zp.asm`, `map_counts.asm`, `mapacc.asm`, `map_bss.asm`, `level_prefix.asm`. `_rotate_body.asm` is inlined in `load_view_trig` (no own label). `overlay.asm` assembles to `overlay.bin` and is prepended to each map.

### Heap `$9712`–`$C000`

Grows down from `SCR_A`. `LoadLevel` one-shots each map (4-byte header +
PIC overlay + reloc dest words + packed map). `bind_map` copies the 23-byte
header and name, SMC-`jsr`s the overlay (`bind_apply` then `patch_map_smc`),
then `heap_top = map_base` dumps the prefix. At most `ROOM_MAX_TYPES` (2)
fused enemy banks are then resident for the current room. Play peak is packed
map plus the worst room's banks; load peak is packed map plus `LEVEL_PREFIX`.
`tools/checkheap.py` prints OVER when slack is zero or negative and still lets the build finish. A room over `ROOM_MAX_TYPES`, or a missing pose, still fails.
`MAP_MAX_BYTES` 4096 is a packed-map cap; prefix is extra.

Enemy bank bytes (from `enemy_sizes.asm`, including QAI1 header, optional
relocatable behavior code, pose data, SFX, and clip events): human 1368,
turnkey 1919, strider 1521, scorpion 2097, skate 1521, moth 2097 (2026-12-14).

Current gate (`build-report.json`, avail 6975, `LEVEL_PREFIX` 2239):

| Level | Map | Worst room | Need | Slack |
| :--- | ---: | :--- | ---: | ---: |
| MAPA | 2023 | 1965 (room 5: imp) | 4262 | 2713 |

(Figures are from the old E1M1; rerun `tools/build.py` for current numbers.)
Caps: `MAP_MAX_BYTES` 4096, pose payload 4096, fused bank 8192.

## VIC Bank 3 overview

| Address | Size | Use |
| :--- | ---: | :--- |
| `$C000`–`$C3E7` | 1000 | Screen matrix A (HUD + 24×16 viewport tiles) |
| `$C3E8`–`$C3F7` | 16 | Unused (past 40×25 matrix) |
| `$C3F8`–`$C3FF` | 8 | VIC sprite pointers for matrix A |
| `$C400`–`$C7E7` | 1000 | Screen matrix B |
| `$C7E8`–`$C7F7` | 16 | Unused |
| `$C7F8`–`$C7FF` | 8 | VIC sprite pointers for matrix B |
| `$C800`–`$C8FF` | 256 | Pistol body sprites 0–3 (`WPN_RAM`, 4×64) |
| `$C900`–`$C93F` | 64 | Sprite 4 muzzle flash (`WPN_FLASH`) |
| `$C940`–`$C97F` | 64 | Unused |
| `$C980`–`$C9BF` | 64 | Sprite 6 enemy muzzle (`WPN_EMUZ`) |
| `$C9C0`–`$C9FF` | 64 | Sprite 7 impact splat (`WPN_SPLAT`) |
| `$CA00`–`$CE81` | 642 | Project / clip / game scratch (table below) |
| `$CE82`–`$CFFF` | 382 | Play BSS: enemy state, rocket SoA, hitscan/FX, barrel chain, movement scratch, and AI-bank relocation scratch through `$CFCB`; remainder free before charset A |
| `$D000`–`$D5FF` | 1536 | Charset A top cols 0–23 (viewport) |
| `$D600`–`$D607` | 8 | Char 192 `$FF` margin glyph |
| `$D608`–`$D747` | 320 | `SINTAB` (COSTAB = SINTAB+64 at `$D648`) |
| `$D748`–`$D7FF` | 184 | Unused tail pad |
| `$D800`–`$DDFF` | 1536 | Charset A bottom cols 0–23 |
| `$DE00`–`$DE07` | 8 | Char 192 `$FF` |
| `$DE08`–`$DE87` | 128 | `invzl` |
| `$DE88`–`$DEFF` | 120 | Unused |
| `$DF00`–`$DFFF` | 256 | `ALOGTAB` |
| `$E000`–`$E5FF` | 1536 | Charset B top cols 0–23 |
| `$E600`–`$E607` | 8 | Char 192 `$FF` |
| `$E608`–`$E687` | 128 | `invzh` |
| `$E688`–`$E6FF` | 120 | Unused |
| `$E700`–`$E7FF` | 256 | `ALOGHI` |
| `$E800`–`$EDFF` | 1536 | Charset B bottom cols 0–23 |
| `$EE00`–`$EE07` | 8 | Char 192 `$FF` |
| `$EE08`–`$EEF3` | 236 | Krill `loadraw` on `doom64-krill.d64`; unused hole on the KERNAL disk |
| `$EEF4`–`$EEFF` | 12 | Spare after resident |
| `$EF00`–`$EFFF` | 256 | `LOGTAB` |
| `$F000`–`$F1FF` | 512 | `sqlo` (disk `sqt`) |
| `$F200`–`$F3FF` | 512 | `sqhi` |
| `$F400`–`$F5FF` | 512 | `negsqlo` |
| `$F600`–`$F7FF` | 512 | `negsqhi` |
| `$F800`–`$FFFF` | 2048 | UI charset (`UI_CHARSET`, disk `fnt`). `$FFFA–$FFFF` = NMI/RESET/IRQ (char 255 unused) |

`$D018` pointers: matrix A `$C000` / B `$C400`; viewport charsets `$D000`/`$D800` vs `$E000`/`$E800` (mid-screen split); HUD uses `$F800`. Quarter-square tables (`sqlo` / `sqhi` / `negsqlo` / `negsqhi`) load at `$F000` (disk `sqt`, under KERNAL). GAME / heap / play BSS: section above.

A-side LUTs (`SINTAB`, `invzl`, `ALOGTAB`) sit under I/O; math runs with `$01=$30`.

## `$CA00+` scratch

Vertex tables are 16 slots. Edge clip tables are 32 slots. Unique-X/Z product tables are 6 slots (rooms still cook at 4 unique).

| Address | Size | Label | Notes |
| :--- | ---: | :--- | :--- |
| `$CA00` | 16 | `PROJ_X` | Screen X (lo) |
| `$CA10` | 16 | `PROJ_Y` | Screen Y (lo) |
| `$CA20` | 16 | `PROJ_Z` | View Z (lo) |
| `$CA30` | 16 | `CAM_X` | View X (lo) |
| `$CA40` | 16 | `CAM_Y` | View Y (lo) |
| `$CA50` | 16 | `CAM_Z` | View Z (lo) |
| `$CA60` | 16 | `PROJ_XH` | Screen X (hi) |
| `$CA70` | 16 | `PROJ_YH` | Screen Y (hi) |
| `$CA80` | 16 | `CAM_XH` | View X (hi) |
| `$CA90` | 16 | `CAM_YH` | View Y (hi) |
| `$CAA0` | 16 | `CAM_ZH` | View Z (hi) |
| `$CAB0` | 16 | `PROJ_ZH` | View Z projected (hi) |
| `$CAC0` | 32 | `EDGE_VIS` | 1 = stroke this packed edge |
| `$CAE0` | 32 | `CLIP_X0` | Clipped endpoint X0 |
| `$CB00` | 32 | `CLIP_Y0` | Clipped endpoint Y0 |
| `$CB20` | 32 | `CLIP_X1` | Clipped endpoint X1 |
| `$CB40` | 32 | `CLIP_Y1` | Clipped endpoint Y1 |
| `$CB60` | 4 | `frame_t0` | CIA2 cascade snapshot |
| `$CB64` | 4 | `frame_cy` | Frame period (cascade delta) |
| `$CB68` | 4 | `casc_now` | Last CIA2 read |
| `$CB6C` | 4 | — | Unused |
| `$CB70` | 8 | `PROC_KIND` | Process SoA (`PROC_NUM`=8) |
| `$CB78` | 8 | `PROC_A` | Door / elev id |
| `$CB80` | 8 | `PROC_B` | Dest / next kind |
| `$CB88` | 8 | `PROC_C` | Timer lo |
| `$CB90` | 8 | `PROC_D` | Timer hi |
| `$CB98` | 8 | `PROC_E` | Elev home Y |
| `$CBA0` | 8 | `PROC_L` | Local SoA index |
| `$CBA8` | 1 | `floor_slope` | 1 if this frame's floor is a ramp |
| `$CBA9` | 1 | `trig_inside` | Occupancy bits; Nth same-room trigger |
| `$CBAA` | 2 | `hurt_ms_l/h` | Hurt-trigger cooldown remaining |
| `$CBAC` | 4 | — | Unused |
| `$CBB0` | 4 | — | Was `elev_y`. Unused. |
| `$CBB4` | 1 | `elev_noise_n` | SID V3 rumble refcount |
| `$CBB5` | 1 | `den_arm` | 1 = DEN held off, 2 = view IRQ may set DEN |
| `$CBB6` | 1 | `pub_ff` | `frame_flag` when the draw buffer was published |
| `$CBB7` | 1 | `pub_ph` | `irq_phase` then (0 = before this frame's view IRQ) |
| `$CBB8` | 6 | `proc_tmp0`…`proc_tmp5` | Process scratch |
| `$CBBE` | 2 | `in_fwd` | Hold ms (IRQ) |
| `$CBC0` | 2 | `in_back` | |
| `$CBC2` | 2 | `in_strafel` | |
| `$CBC4` | 2 | `in_strafer` | |
| `$CBC6` | 2 | `in_turn_l` | |
| `$CBC8` | 2 | `in_turn_r` | |
| `$CBCA` | 2 | `hold_fwd` | Frame snapshot |
| `$CBCC` | 2 | `hold_back` | |
| `$CBCE` | 2 | `hold_strafel` | |
| `$CBD0` | 2 | `hold_strafer` | |
| `$CBD2` | 2 | `hold_turn_l` | |
| `$CBD4` | 2 | `hold_turn_r` | |
| `$CBD6` | 1 | `in_use` | K latch |
| `$CBD7` | 1 | `key_use` | |
| `$CBD8` | 1 | `key_use_was` | Rising-edge debounce |
| `$CBD9` | 1 | `pl_falling` | 0 grounded, 1 airborne |
| `$CBDA` | 1 | `fall_vl` | 8.8 downward vel lo |
| `$CBDB` | 1 | `fall_vh` | 8.8 downward vel hi |
| `$CBDC` | 1 | `fall_y0` | `cam_yh` at fall start |
| `$CBDD` | 1 | `fall_acc` | leftover ms toward `FALL_TICK_MS` |
| `$CBDE` | 6 | `UX` | Unique world X |
| `$CBE4` | 6 | `UZ` | Unique world Z |
| `$CBEA` | 16 | `VY` | Per-vert world Y |
| `$CBFA` | 6 | `XC_L` | UX × cos (lo) |
| `$CC00` | 6 | `XC_H` | UX × cos (hi) |
| `$CC06` | 6 | `XS_L` | UX × sin (lo) |
| `$CC0C` | 6 | `XS_H` | UX × sin (hi) |
| `$CC12` | 6 | `ZC_L` | UZ × cos (lo) |
| `$CC18` | 6 | `ZC_H` | UZ × cos (hi) |
| `$CC1E` | 6 | `ZS_L` | UZ × sin (lo) |
| `$CC24` | 6 | `ZS_H` | UZ × sin (hi) |
| `$CC2A` | 1 | `in_fire` | Weapon BSS |
| `$CC2F` | 1 | `key_fire` | |
| `$CC35` | 1 | `wpn_pose` | |
| `$CC36` | 2 | `fire_rpt_l/h` | |
| `$CC38` | 2 | `flash_ms_l/h` | |
| `$CC3A` | 1 | `flash_phase` | Pistol muzzle |
| `$CC3D` | 1 | `wpn_y` | |
| `$CC3F` | 1 | `anim_step` | |
| `$CC40` | 2 | `anim_ms_l/h` | |
| `$CC44` | 1 | `wpn_tmp0` | |
| `$CC48` | 2 | `emuz_ms_l/h` | |
| `$CC4A` | 1 | `emuz_on` | |
| `$CC4B` | 1 | `emuz_xmsb` | |
| `$CC4C` | 20 | — | Unused (was 8-slot door view SoA) |
| `$CC60` | 16 | `VOC` | Cohen–Sutherland outcode, or `OC_NEAR` ($80) when z < ZCLIP |
| `$CC70` | 1 | `clip_n` | `mesh_clip` edges left |
| `$CC71` | 2 | `nc_n` / `nc_d` | Near clip: scaled (ZCLIP − zB) / (zF − zB) |
| `$CC73` | 1 | `nc_v` | Near clip: CAM index across `lerp16` |
| `$CC74` | 1 | `nc_s` | Near clip: behind endpoint's ox/oy slot (0/4) |
| `$CC75` | 11 | — | Unused |
| `$CC80` | 16 | `VSX` | Front-vert screen X |
| `$CC90` | 16 | `VSY` | Front-vert screen Y |
| `$CCA0` | 16 | `COL_DONE` | XZ-column project cache |
| `$CCB0` | 16 | `COL_INVL` | |
| `$CCC0` | 16 | `COL_INVH` | |
| `$CCD0` | 16 | `COL_INVK` | |
| `$CCE0` | 16 | `COL_PXL` | |
| `$CCF0` | 16 | `COL_PXH` | |
| `$CD01` | 1 | `combat_armor` | |
| `$CD04` | 32 | — | Unused (was `th_taken`; now `TH_MAX` = 128 B at `play_bss_free`, `$061A`) |
| `$CD24` | 1 | `player_hp` | 0..`PLAYER_HP_MAX` |
| `$CD25` | 1 | `player_armour` | starts 0; no pickups yet |
| `$CD26` | 24 | `en_state` | `ENEMY_MAX` |
| `$CD3E` | 24 | `en_frame` | |
| `$CD56` | 24 | `drop_taken` | |
| `$CD6E` | 24 | `drop_x` | |
| `$CD86` | 24 | `drop_y` | |
| `$CD9E` | 24 | `drop_z` | |
| `$CDB6` | 24 | `drop_room` | |
| `$CDCE` | 24 | `drop_type` | |
| `$CDE6` | 24 | `en_hp` | |
| `$CDFE` | 24 | `en_timer` | |
| `$CE16` | 24 | `en_timer_h` | |
| `$CE2E` | 24 | `en_step` | |
| `$CE46` | 24 | `en_step_h` | |
| `$CE5E` | 24 | `en_dir` | |
| `$CE76` | 1 | `gunshot_wake` | |
| `$CE77` | 5 | `ai_dirtry` | Dodge candidates |
| `$CE7C` | 1 | `ai_turn` | |
| `$CE7D` | 1 | `ai_probe` | |
| `$CE7E` | 1 | `emuz_vx` | Staged sprite 6 |
| `$CE7F` | 1 | `emuz_vy` | |
| `$CE80` | 1 | `emuz_col` | |
| `$CE81` | 1 | `emuz_pending` | |
| `$CE82` | 1 | `fb_probe_y` | floor_below inclusive max walkable Y |
| `$CE83` | 2 | `death_wait_l/h` | Death hold ms |
| `$CE85` | 1 | `col_room` | Collision room for inset/floor/solid |
| `$CE86` | 1 | `splat_xmsb` | |
| `$CE87` | 1 | `splat_vx` | |
| `$CE88` | 1 | `splat_vy` | |
| `$CE89` | 1 | `splat_col` | |
| `$CE8A` | 1 | `trig_seen` | update_triggers: b0 hurt ticked, b1 msg overlap |
| `$CE8B` | 1 | `shot_hit_i` | |
| `$CE8C` | 1 | `shot_hit_z` | |
| `$CE8D` | 1 | `hurt_flash_l` | Remaining red-border ms lo |
| `$CE8E` | 1 | `hurt_flash_h` | Remaining red-border ms hi |
| `$CE8F` | 1 | `bite_splat_i` | |
| `$CE90` | 2 | `status_ms_l/h` | Status HUD remaining ms |
| `$CE92` | 1 | `door_i0` | Room door slice start |
| `$CE93` | 1 | `door_i1` | Exclusive end |
| `$CE94` | 1 | `sw_match` | Cooked door/enable-tag id while unlocking/arming |
| `$CE95` | 24 | `en_pat_n` | `ENEMY_MAX` |
| `$CEAD` | 24 | `en_pain_i` | `ENEMY_MAX` |
| `$CEC5` | 1 | `have_keys` | |
| `$CF7B` | 7 | `splat_wx/wy/wz`, `splat_jx/jy`, `splat_anch`, `splat_trk` | World-anchored splat: hit point, screen jitter, flags (`splat_track`) |
| `$CFE2` | 8 | `elev_y` | `MAP_NELEVS` ≤ 8 |
| `$CFEA` | 1 | `elev_match` | Tag group while an elevator trigger fans out |
| `$CFEB` | 1 | `elev_hits` | Cars that started moving on this fan-out |
