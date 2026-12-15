; QSAVE overlay: Shift-S quicksave / Shift-L quickload, and the state each map keeps
; while the player is elsewhere.
; Assembled at QS_OVL inside bank 0 and loaded there once at boot (mkatr.py
; entry QSAVE, a8boot.asm job), so it runs and reads map columns with
; PORTB_PLAY. The payload buffer qso_buf is the top of the cutscene block (QS_BUF),
; free whenever this runs. SIO goes through qs_sector (resident), which parks ZP and
; pages 2-3 in the bitmap around each sector; bank 2 through bk_sector (loader.asm).
; Build: after the reloc assemble of GAME (genqsyms.py reads game.lbl).
;
; A = QSO_*. C=0 ok, C=1 failed.
;   SAVE     write the map records that changed, then pack and write the current state.
;   VERIFY   read it and every record it lists into bank 2, set level_num. C=1 = no save.
;   RESTORE  after restart_level has rebuilt that map: apply it.
;   STASH    leaving level_num: pack the state into that map's record in bank 2.
;   RECALL   from play_up2, map just built: apply its record, if it has one.
;   LAND     arrived (or new game): remember bits / contracts / shop / chart.
;   DIED     before the restart: put those back. The map's record still holds the map as it
;            was on landing, so RECALL does the rest.
;   NEW      new game: forget every record. Bank 0 and 2 survive the menu.
;
; Record (QSAVE_N sectors, zero padded, 8-bit checksum over all of it), the same for the
; quicksave and for a map:
;   0 magic  1 version  2 checksum (sum of the record == 0)  3 level_num
;   4 nenemies  5 ndoors  6 nthings  7 nelevs  8 ntrigs
;   9 rec_mask lo, hi (quicksave only: which map records belong to it)
;   11 sectors used: only those go to disk
;   then the field groups of qso_tab, door bytes (key | hidden bit),
;   elevator destination Y, then UNHIDE_MAX unhide timers (tag, ms lo, ms hi).
; Slot 0..15 = map 1..16, QSLOT_CUR = the quicksave. Disk: QSAVE_SEC + slot * QSAVE_N.
; Bank 2: $4000 + slot * $300.
; Map counts that do not match the map that was reloaded (editor rebuilt
; the level since the save) restore the inventory only; a map record is ignored.
; RECALL keeps the dead where they fell and sends the living back to their posts at full HP.
; Overlay state lives in the overlay's own bytes; ZP pointers are scratch
; here (qs_sector restores ZP), nothing in them is live across the call.
!cpu 6502
!to "qsave.prg", cbm

!source "build_flags.asm"
!source "mem.asm"
!source "zp.asm"
!source "map_counts.asm"
!source "map_bss.asm"
!source "qsyms.asm"
!zone a8qsave

QSO_MAGIC	= $a5
QSO_VER		= 9			; 9: closed contracts and the scan count
QSO_HDR		= 12
QSO_BYTES	= QSAVE_N * 128
OP_READ		= $52			; same values as the SIO commands qs_sector takes
OP_WRITE	= $57
qso_buf		= QS_BUF

!if MAP_NLEVELS > QSLOT_CUR {
	!error "more maps than record slots"
}
!if QSO_BYTES != $300 or <qso_buf != 0 {
	!error "record size and qso_buf: bank address and sector count math assume 3 whole pages"
}

!macro qmsg .m {
	lda #<.m
	ldy #>.m
	jsr cheat_show
}

; Field descriptor: address, selector. Selector bit 7 = the address is a
; map column pointer word (en_x ...), low bits index qso_n (element count).
!macro qf .a, .s {
	!word .a
	!byte .s
}

; Run one field group of qso_tab.
!macro grp .g {
	lda #.g - qso_tab
	jsr qso_fields
}

*= QS_OVL
qso_entry
	asl
	tax
	lda qso_ops+1,x
	pha
	lda qso_ops,x
	pha
	rts
qso_ops
	!word qso_save-1, qso_verify-1, qso_restore-1, qso_stash-1
	!word qso_recall-1, qso_landed-1, qso_died-1, qso_new-1

; ---------------------------------------------------------------------
qso_save
	ldx #0				; map records the disk does not have yet
.sv_rec
	stx qso_map
	jsr qso_bit
	and rec_dirty,y
	beq .sv_rn
	lda #OP_READ
	ldx qso_map
	jsr qso_bank
	lda #OP_WRITE
	ldx qso_map
	jsr qso_disk
	bcs .sv_bad
	ldx qso_map
	jsr qso_bit
	eor rec_dirty,y
	sta rec_dirty,y
.sv_rn
	ldx qso_map
	inx
	cpx #MAP_NLEVELS
	bcc .sv_rec
	jsr qso_pack
	bcs .sv_bad
	lda #OP_WRITE
	ldx #QSLOT_CUR
	jsr qso_disk
	bcs .sv_bad
	+qmsg qso_m_saved
	clc
	rts
.sv_bad
	+qmsg qso_m_fail
	sec
	rts

; The whole state -> qso_buf, checksummed. C=1 if it does not fit.
qso_pack
	jsr qso_counts
	jsr qso_zero
	lda #QSO_MAGIC
	sta qso_buf
	lda #QSO_VER
	sta qso_buf+1
	lda level_num
	sta qso_buf+3
	lda map_nenemies
	sta qso_buf+4
	lda map_ndoors
	sta qso_buf+5
	lda map_nthings
	sta qso_buf+6
	lda map_nelevs
	sta qso_buf+7
	lda map_ntrigs
	sta qso_buf+8
	lda rec_mask
	sta qso_buf+9
	lda rec_mask+1
	sta qso_buf+10
	lda #OP_WRITE
	sta qso_op
	jsr qso_cursor
	+grp qso_t_load
	+grp qso_t_key
	+grp qso_t_prog
	+grp qso_t_land
	+grp qso_t_pos
	+grp qso_t_wld
	+grp qso_t_enm
	jsr qso_doors
	jsr qso_elevs
	jsr qso_unhides
	lda src_ptr			; sectors used = (cursor - qso_buf + 127) / 128
	clc
	adc #127
	tax
	lda src_ptr+1
	adc #0
	sec
	sbc #>qso_buf
	cpx #$80
	rol
	cmp #QSAVE_N + 1
	bcs .pk_rts
	sta qso_buf+11
	jsr qso_sum			; checksum byte is still 0
	eor #$ff
	clc
	adc #1
	sta qso_buf+2
	clc
.pk_rts
	rts

; ---------------------------------------------------------------------
qso_verify
	lda #OP_READ
	ldx #QSLOT_CUR
	jsr qso_disk
	bcs qso_none
	jsr qso_check
	bcs qso_none
	lda qso_buf+3
	beq qso_none
	cmp #MAP_NLEVELS + 1
	bcs qso_none
	sta level_num
	lda qso_buf+9
	sta rec_mask
	lda qso_buf+10
	sta rec_mask+1
	lda #0
	sta rec_dirty
	sta rec_dirty+1
	lda #OP_WRITE
	ldx #QSLOT_CUR
	jsr qso_bank
	ldx #0
.vf_rec
	stx qso_map
	jsr qso_bit
	and rec_mask,y
	beq .vf_n
	lda #OP_READ
	ldx qso_map
	jsr qso_disk
	bcc .vf_put
	lda #0				; unreadable: RECALL will refuse it, that map starts fresh
	sta qso_buf
.vf_put
	lda #OP_WRITE
	ldx qso_map
	jsr qso_bank
.vf_n
	ldx qso_map
	inx
	cpx #MAP_NLEVELS
	bcc .vf_rec
	clc
	rts
qso_none
	+qmsg qso_m_none
	sec
	rts

; ---------------------------------------------------------------------
qso_restore
	lda #OP_READ			; VERIFY left it in bank 2
	ldx #QSLOT_CUR
	jsr qso_bank
	jsr qso_check
	bcs qso_none
	jsr qso_counts
	lda #OP_READ
	sta qso_op
	jsr qso_cursor
	+grp qso_t_load			; hp, ammo, powerup
	+grp qso_t_key
	+grp qso_t_prog			; bits, contracts, shop, chart
	+grp qso_t_land
	jsr qso_cmp_counts
	bcs .rs_inv
	+grp qso_t_pos
	jsr qso_world
.rs_inv
	jsr ready_weapon
	jsr hud_ammo
	jsr hud_keys
	+qmsg qso_m_loaded
	clc
	rts

; ---------------------------------------------------------------------
qso_stash
	jsr qso_pack
	bcs .st_rts
	ldx level_num
	dex
	lda #OP_WRITE
	jsr qso_bank
	ldx level_num
	dex
	jsr qso_bit
	pha
	ora rec_mask,y
	sta rec_mask,y
	pla
	ora rec_dirty,y
	sta rec_dirty,y
	clc
.st_rts
	rts

; ---------------------------------------------------------------------
qso_recall
	ldx level_num
	dex
	jsr qso_bit
	and rec_mask,y
	beq .rc_rts
	ldx level_num
	dex
	lda #OP_READ
	jsr qso_bank
	jsr qso_check
	bcs .rc_rts
	lda qso_buf+3
	cmp level_num
	bne .rc_rts
	jsr qso_counts
	jsr qso_cmp_counts
	bcs .rc_rts
	lda #OP_READ
	sta qso_op
	jsr qso_cursor
	lda #$ff
	sta qso_skip
	+grp qso_t_load
	lda #0
	sta qso_skip
	+grp qso_t_key			; its keycard is gone from the map, so it comes back here
	lda #$ff
	sta qso_skip
	+grp qso_t_prog
	+grp qso_t_land
	+grp qso_t_pos
	lda #0
	sta qso_skip
	inc qso_home
	jsr qso_world
	dec qso_home
.rc_rts
	rts

; ---------------------------------------------------------------------
qso_landed
	lda #OP_WRITE
	bne qso_snap
qso_died
	lda #OP_READ
qso_snap
	sta qso_op
	lda #<qso_land
	sta src_ptr
	lda #>qso_land
	sta src_ptr+1
	+grp qso_t_prog
	rts

qso_new
	lda #0
	sta rec_mask
	sta rec_mask+1
	sta rec_dirty
	sta rec_dirty+1
	rts

; ---------------------------------------------------------------------
; The map half of a record, cursor on qso_t_wld, then settle the player on the result.
qso_world
	+grp qso_t_wld			; pickups, triggers, enemy states
	+grp qso_t_enm			; enemies, drops
	jsr qso_doors
	jsr qso_elevs
	jsr qso_unhides
	jsr elev_reseat_pickups		; authored-on-car pickups follow the restored stop
	ldx #0				; living enemies wake up idle at frame 0
.rs_en
	cpx map_nenemies
	bcs .rs_place
	lda en_state,x
	cmp #EN_DYING
	bcs .rs_en_n
	lda #EN_IDLE
	sta en_state,x
	lda #0
	sta en_frame,x
	sta en_pain_i,x
.rs_en_n
	inx
	bne .rs_en
.rs_place
	lda room_idx
	jsr set_room_idx
	lda #0
	sta pl_falling
	sta jump_on
	sta jump_held
	sta boost_used
	sta fall_vl
	sta fall_vh
	sta fall_vf
	sta fall_y0
	sta fall_acc
	lda #$ff
	sta pl_on_elev
	sta palette_room		; main's maybe_room_palette repaints
	sec
	lda cam_yh
	sbc #EYE_HEIGHT
	sta floor_y
	jsr update_floor
	jmp sync_eye

; X = slot -> A = its bit, Y = byte of rec_mask / rec_dirty. X kept.
qso_bit
	txa
	and #7
	tay
	lda barrel_bit,y
	pha
	txa
	lsr
	lsr
	lsr
	tay
	pla
	rts

; ---------------------------------------------------------------------
; Element counts for the selectors: 0 one, 1 enemies, 2 things, 3 triggers.
qso_counts
	lda #1
	sta qso_n
	lda map_nenemies
	sta qso_n+1
	lda map_nthings
	sta qso_n+2
	lda map_ntrigs
	sta qso_n+3
	rts

; C=1 if the saved counts differ from the loaded map.
qso_cmp_counts
	lda qso_buf+4
	cmp map_nenemies
	bne .cc_bad
	lda qso_buf+5
	cmp map_ndoors
	bne .cc_bad
	lda qso_buf+6
	cmp map_nthings
	bne .cc_bad
	lda qso_buf+7
	cmp map_nelevs
	bne .cc_bad
	lda qso_buf+8
	cmp map_ntrigs
	bne .cc_bad
	clc
	rts
.cc_bad
	sec
	rts

; C=1 if magic, version or checksum is wrong.
qso_check
	lda qso_buf
	cmp #QSO_MAGIC
	bne .ck_bad
	lda qso_buf+1
	cmp #QSO_VER
	bne .ck_bad
	jsr qso_sum
	bne .ck_bad
	clc
	rts
.ck_bad
	sec
	rts

; A = OP_READ / OP_WRITE, X = slot: disk <-> qso_buf, only the sectors the record uses.
; C=1 on a disk error.
qso_disk
	sta qso_op
	txa				; slot * QSAVE_N (6)
	asl
	stx qso_t
	adc qso_t
	asl
	sta qso_t
	lda qso_op
	cmp #OP_READ
	bne .io_go
	jsr qso_zero			; a short read leaves zeros behind it
.io_go
	lda #0
	sta qso_i
.io_lp
	lda qso_i
	clc
	adc qso_t
	adc #<QSAVE_SEC
	sta sio_sec_l
	lda #>QSAVE_SEC
	adc #0
	sta sio_sec_h
	jsr qso_dst
	lda qso_op
	jsr qs_sector
	bcs .io_rts
	inc qso_i
	lda qso_i
	cmp #QSAVE_N
	bcs .io_ok
	cmp qso_buf+11
	bcc .io_lp
.io_ok
	clc
.io_rts
	rts

; A = OP_READ / OP_WRITE, X = slot: bank 2 <-> qso_buf, all of it.
qso_bank
	sta qso_op
	stx qso_t
	txa
	asl
	adc qso_t
	adc #>REC_BASE
	sta qso_t			; page of the slot
	lda #0
	sta qso_i
.bk_lp
	jsr qso_dst
	lda sio_dst_l
	sta bk_l
	lda sio_dst_h
	sec
	sbc #>qso_buf
	clc
	adc qso_t
	sta bk_h
	lda qso_op
	jsr bk_sector
	inc qso_i
	lda qso_i
	cmp #QSAVE_N
	bcc .bk_lp
	rts

; sio_dst = qso_buf + qso_i * 128
qso_dst
	lda qso_i
	lsr
	pha
	lda #0
	ror
	sta sio_dst_l
	pla
	clc
	adc #>qso_buf
	sta sio_dst_h
	rts

; ---------------------------------------------------------------------
qso_setbuf
	lda #<qso_buf
	sta src_ptr
	lda #>qso_buf
	sta src_ptr+1
	rts

qso_cursor
	lda #<(qso_buf + QSO_HDR)
	sta src_ptr
	lda #>(qso_buf + QSO_HDR)
	sta src_ptr+1
	rts

qso_adv
	clc
	lda src_ptr
	adc #128
	sta src_ptr
	bcc +
	inc src_ptr+1
+
	rts

qso_zero
	jsr qso_setbuf
	ldx #QSAVE_N
.z1
	ldy #127
	lda #0
.z2
	sta (src_ptr),y
	dey
	bpl .z2
	jsr qso_adv
	dex
	bne .z1
	rts

; A = 8-bit sum of the slot (Z set from it).
qso_sum
	jsr qso_setbuf
	ldx #QSAVE_N
	lda #0
	sta qso_t
.s1
	ldy #127
.s2
	lda qso_t
	clc
	adc (src_ptr),y
	sta qso_t
	dey
	bpl .s2
	jsr qso_adv
	dex
	bne .s1
	lda qso_t
	rts

; Payload cursor (src_ptr) byte out / in. Y preserved.
qso_put
	sty qso_y
	ldy #0
	sta (src_ptr),y
	jmp qso_post
qso_get
	sty qso_y
	ldy #0
	lda (src_ptr),y
qso_post
	inc src_ptr
	bne +
	inc src_ptr+1
+
	ldy qso_y
	rts

; Walk the descriptors from table offset A to the $ff entry. qso_op says
; which way: OP_WRITE packs, OP_READ unpacks.
qso_fields
	sta qso_ti
.fl
	ldx qso_ti
	lda qso_tab+2,x
	cmp #$ff
	beq .fl_done
	and #$7f
	tay
	lda qso_n,y
	sta qso_cnt
	lda qso_tab,x
	sta dst_ptr
	lda qso_tab+1,x
	sta dst_ptr+1
	lda qso_tab+2,x
	bpl .fl_go
	ldy #0				; dst_ptr holds the pointer word's address
	lda (dst_ptr),y
	pha
	iny
	lda (dst_ptr),y
	sta dst_ptr+1
	pla
	sta dst_ptr
.fl_go
	ldy #0
.fl_el
	cpy qso_cnt
	bcs .fl_nx
	lda qso_op
	cmp #OP_WRITE
	bne .fl_ld
	lda (dst_ptr),y
	jsr qso_put
	jmp .fl_in
.fl_ld
	jsr qso_get
	bit qso_skip
	bmi .fl_in
	ldx qso_home			; RECALL, enemy fields: only the dead are restored
	beq .fl_st
	ldx qso_ti
	cpx #qso_t_enm - qso_tab
	bcc .fl_st
	pha
	lda en_state,y
	cmp #EN_DYING
	pla
	bcc .fl_in
.fl_st
	sta (dst_ptr),y
.fl_in
	iny
	bne .fl_el
.fl_nx
	lda qso_ti
	clc
	adc #3
	sta qso_ti
	jmp .fl
.fl_done
	rts

; One byte per door: door_key (0..4) | the DOOR_HIDDEN bit of door_type.
qso_doors
	lda door_key
	sta init_ptr
	lda door_key+1
	sta init_ptr+1
	lda door_type
	sta mp_l
	lda door_type+1
	sta mp_h
	ldy #0
.dr
	cpy map_ndoors
	bcs .dr_done
	lda qso_op
	cmp #OP_WRITE
	bne .dr_ld
	lda (mp_l),y
	and #DOOR_HIDDEN
	sta qso_t
	lda (init_ptr),y
	and #7
	ora qso_t
	jsr qso_put
	jmp .dr_in
.dr_ld
	jsr qso_get
	pha
	and #7
	sta (init_ptr),y
	lda (mp_l),y
	and #($ff - DOOR_HIDDEN)
	sta qso_t
	pla
	and #DOOR_HIDDEN
	ora qso_t
	sta (mp_l),y
.dr_in
	iny
	bne .dr
.dr_done
	rts

; One byte per elevator: where it is going. A running lower/raise thinker
; for it holds that in PROC_B, otherwise it is parked at elev_y.
qso_elevs
	ldx #0
.el
	cpx map_nelevs
	bcs .el_done
	lda qso_op
	cmp #OP_WRITE
	bne .el_ld
	lda elev_y,x
	sta qso_t
	ldy #PROC_NUM - 1
.el_pk
	lda PROC_KIND,y
	cmp #PROC_LOWER_ELEV
	beq .el_chk
	cmp #PROC_RAISE_ELEV
	bne .el_nx
.el_chk
	txa
	cmp PROC_L,y
	bne .el_nx
	lda PROC_B,y
	sta qso_t
.el_nx
	dey
	bpl .el_pk
	lda qso_t
	jsr qso_put
	jmp .el_in
.el_ld
	jsr qso_get
	sta elev_y,x
.el_in
	inx
	bne .el
.el_done
	rts

; UNHIDE_MAX timers: tag, remaining ms lo, remaining ms hi. Tag 0 = idle.
qso_unhides
	ldy #0
.uh
	cpy #UNHIDE_MAX
	bcs .uh_done
	lda qso_op
	cmp #OP_WRITE
	bne .uh_ld
	lda uh_tag,y
	jsr qso_put
	lda uh_lo,y
	jsr qso_put
	lda uh_hi,y
	jsr qso_put
	jmp .uh_n
.uh_ld
	jsr qso_get
	sta uh_tag,y
	jsr qso_get
	sta uh_lo,y
	jsr qso_get
	sta uh_hi,y
.uh_n
	iny
	bne .uh
.uh_done
	rts

; ---------------------------------------------------------------------
qso_m_saved	!text "quicksaved", 0
qso_m_loaded	!text "quickloaded", 0
qso_m_none	!text "no quicksave", 0
qso_m_fail	!text "save failed", 0

qso_op		!byte 0
qso_i		!byte 0
qso_ti		!byte 0
qso_cnt		!byte 0
qso_t		!byte 0
qso_y		!byte 0
qso_map		!byte 0
qso_skip	!byte 0			; $80+ = qso_fields steps over the payload, stores nothing
qso_home	!byte 0			; 1 = RECALL
qso_n		!byte 1, 0, 0, 0, QSO_LAND_N
rec_mask	!byte 0, 0		; bit N = map N+1 has a record in bank 2
rec_dirty	!byte 0, 0		; ... that the disk does not have yet
QSO_LAND_N	= 12
qso_land	!fill QSO_LAND_N, 0	; qso_t_prog as it was on landing

; Field groups, each ended by $ff, in record order.
qso_tab
qso_t_load
	+qf player_hp, 0
	+qf player_armour, 0
	+qf combat_armor, 0
	+qf ammo_bullets, 0
	+qf pu_kind, 0
	+qf pu_ms_l, 0
	+qf pu_ms_h, 0
	+qf 0, $ff
qso_t_key
	+qf have_keys, 0
	+qf 0, $ff
qso_t_prog				; QSO_LAND_N bytes
	+qf have_pack, 0
	+qf bits_l, 0
	+qf bits_h, 0
	+qf bounty_acc, 0
	+qf bounty_acc_h, 0
	+qf shop_owned, 0
	+qf shop_owned_h, 0
	+qf ship_seen, 0
	+qf ship_seen_h, 0
	+qf bounty_done, 0
	+qf bounty_done_h, 0
	+qf scan_n, 0
	+qf 0, $ff
qso_t_land
	+qf qso_land, 4
	+qf 0, $ff
qso_t_pos
	+qf room_idx, 0
	+qf cam_xl, 0
	+qf cam_xh, 0
	+qf cam_yl, 0
	+qf cam_yh, 0
	+qf cam_zl, 0
	+qf cam_zh, 0
	+qf yaw, 0
	+qf pitch, 0
	+qf 0, $ff
qso_t_wld
	+qf rune_taken, 0
	+qf th_taken, 2
	+qf tr_purpose, $83
	+qf en_state, 1
	+qf 0, $ff
qso_t_enm				; last: qso_fields tests the offset
	+qf en_hp, 1
	+qf en_frame, 1
	+qf en_pain_i, 1
	+qf en_dir, 1
	+qf drop_taken, 1
	+qf drop_x, 1
	+qf drop_y, 1
	+qf drop_z, 1
	+qf drop_room, 1
	+qf drop_type, 1
	+qf en_scan, 1
	+qf en_x, $81
	+qf en_y, $81
	+qf en_z, $81
	+qf en_rot, $81
	+qf 0, $ff
!if * - qso_tab > 255 {
	!error "qso_tab offsets are one byte"
}

qso_code_end = *
!if qso_code_end > QS_OVL_LIMIT {
	!error "QSAVE overlay runs past the end of bank 0: end=", qso_code_end
}
