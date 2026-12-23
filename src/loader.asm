; Disk load — maps + enemy poses pack downward from the heap ceiling.
; SIO is a8sio.asm. LoadPrg is the only disk entry.
!zone loader

!source "asset_sizes.asm"
!source "level_prefix.asm"
!source "cut_maps.asm"

; Filenames are 0-terminated.
level_dos_name
	!text "MAPA"
	!byte 0

en_name_lo
	!byte <en_n0, <en_n1, <en_n2, <en_n3, <en_n4, <en_n5
en_name_hi
	!byte >en_n0, >en_n1, >en_n2, >en_n3, >en_n4, >en_n5
en_n0	!text "HUMAN"
	!byte 0
en_n1	!text "TURNKEY"
	!byte 0
en_n2	!text "STRIDER"
	!byte 0
en_n3	!text "SCORPION"
	!byte 0
en_n4	!text "SKATE"
	!byte 0
en_n5	!text "MOTH"
	!byte 0

; MAP<letter> from level_num (1..MAP_NLEVELS -> A..).
FormatDosName
	lda #'M'
	sta level_dos_name
	lda #'A'
	sta level_dos_name + 1
	lda #'P'
	sta level_dos_name + 2
	lda level_num
	clc
	adc #'A' - 1
	sta level_dos_name + 3
	rts

; load_irq_off lives in a8sio.asm (segment A): LoadPrg needs it before B is loaded.

; DMA off. a8_vbi keeps it off while den_arm == 1.
blank_screen
	lda #0
	sta $d400
	rts


; Shift-S / Shift-L. a8_keys latches one per press. The QSAVE overlay (a8qsave.asm)
; is loaded over bitmap A with the view blanked, then the span is zeroed and the
; view stays dark until main publishes a frame (den_arm 1 -> 2). A save leaves the
; game alone. A load runs the overlay's verify, rebuilds the map with
; restart_level, then reloads the overlay to restore the state on top of it.
poll_quick_keys
	lda in_qload
	bne .pq_load
	lda in_qsave
	beq .pq_rts
	lda #0
	sta in_qsave
	lda player_hp
	beq .pq_rts				; dead: nothing to save
	jsr .pq_blank
	lda #QSO_SAVE
	jsr qs_call
	jmp .pq_end
.pq_load
	lda #0
	sta in_qload
	jsr .pq_blank
	lda #QSO_VERIFY				; sets level_num
	jsr qs_call
	bcs .pq_end
	jsr restart_level
	bcs .pq_hang
	lda #QSO_RESTORE
	jsr qs_call
.pq_end
	jsr maybe_stream_room			; the restored room's enemy banks
	jmp a8_nmi_on
.pq_hang
	jmp load_fail_hang
.pq_blank
	jsr blank_screen
	lda #1
	sta den_arm
.pq_rts
	rts

; A = overlay command. The QSAVE overlay is resident in bank 0 (loaded once
; at boot), so this is a plain call; its C comes back.
qs_call
	jmp QS_OVL

; 128 bytes between sio_dst (bank 0) and bk_l/h (bank 2), for the QSAVE overlay. A = $57:
; to bank 2, else from it. Bounces through the sector buffer: the window shows one bank.
; NMI may be on: its code is outside the window and it puts PORTB back.
bk_sector
	cmp #$57
	beq .bs_w
	lda bk_l
	ldy bk_h
	sta .bs_ld + 1
	sty .bs_ld + 2
	lda sio_dst_l
	ldy sio_dst_h
	sta .bs_st + 1
	sty .bs_st + 2
	lda #PORTB_BANK2
	ldx #PORTB_PLAY
	bne .bs_go
.bs_w
	lda sio_dst_l
	ldy sio_dst_h
	sta .bs_ld + 1
	sty .bs_ld + 2
	lda bk_l
	ldy bk_h
	sta .bs_st + 1
	sty .bs_st + 2
	lda #PORTB_PLAY
	ldx #PORTB_BANK2
.bs_go
	sta $d301
	ldy #127
.bs_ld
	lda $ffff,y
	sta A8_SECBUF,y
	dey
	bpl .bs_ld
	stx $d301
	ldy #127
.bs_lp
	lda A8_SECBUF,y
.bs_st
	sta $ffff,y
	dey
	bpl .bs_lp
	lda #PORTB_PLAY
	sta $d301
	rts
bk_l	!byte 0
bk_h	!byte 0

; X = map 1..MAP_NLEVELS. Leave this map (its state goes to its record) and arrive on that
; one: ship, exit trigger, map cheat. HP / ammo / bits carry over; keys are per map and come
; back with the record. C=1 load failed.
go_map
	stx gm_to
	lda #QSO_STASH
	jsr qs_call
	lda gm_to
	sta level_num
	lda #0
	sta have_keys
	jsr restart_level
	bcs .gm_rts
	lda #QSO_LAND
	jsr qs_call
	lda #1
	sta den_arm				; DEN stays off until the next published frame
	jsr enter_card
	clc
.gm_rts
	rts
gm_to	!byte 0

; A=size lo, Y=size hi → load_dest = heap_top = heap_top - size.
; C=0 ok; C=1 would run below the bank-0 heap floor (new top <= DYN_BASE). heap_top unchanged on fail.
heap_alloc
	sta bind_n
	sty map_sv_a
	sec
	lda heap_top
	sbc bind_n
	sta load_dest
	lda heap_top+1
	sbc map_sv_a
	sta load_dest+1
	lda #<DYN_BASE
	cmp load_dest
	lda #>DYN_BASE
	sbc load_dest+1
	bcs .ha_fail				; heap floor >= new top
	lda load_dest
	sta heap_top
	lda load_dest+1
	sta heap_top+1
	clc
	rts
.ha_fail
	sec
	rts

; LoadLevel — blank + one map load (prefix overlay+reloc, then packed map).
; Heap grows down from SCR_A. Prefix is bind/patch overlay + dest words;
; bind_map header/name, SMC-jsr overlay, heap_top = map_base (dump prefix).
; load_in_play=0: cold. =1: in-play. C=0 ok, C=1 error. Caller re-inits VIC/IRQ.
LoadLevel
	jsr load_irq_off			; play IRQ dead before any disk

	jsr blank_screen
	lda #1
	sta den_arm
.ll_dos

	lda #<HEAP_LIM
	sta heap_top
	lda #>HEAP_LIM
	sta heap_top+1

	jsr FormatDosName
	ldx level_num
	dex					; 0..MAP_NLEVELS-1
	cpx #MAP_NLEVELS
	bcs .ll_fail
	lda map_size_lo,x
	ora map_size_hi,x
	beq .ll_fail
	lda map_size_lo,x
	clc
	adc #<LEVEL_PREFIX
	pha
	lda map_size_hi,x
	adc #>LEVEL_PREFIX
	tay
	pla
	jsr heap_alloc
	bcs .ll_fail
	ldx #<level_dos_name
	ldy #>level_dos_name
	jsr LoadPrg
	bcs .ll_fail
	clc
	lda load_dest
	adc #<LEVEL_PREFIX
	sta map_base
	lda load_dest+1
	adc #>LEVEL_PREFIX
	sta map_base+1
	clc
	lda load_dest
	adc #<RELOC_OFF
	sta reloc_base
	lda load_dest+1
	adc #>RELOC_OFF
	sta reloc_base+1
	jsr bind_map
	bcs .ll_fail
	lda map_base
	sta heap_top
	lda map_base+1
	sta heap_top+1

	; No level-wide enemy load any more: maybe_stream_room pulls the current
	; room's types once world_init has set room_idx. Establish "nothing
	; resident" for real -- the flags live in BSS and are not zero on entry.
	jsr clear_pose_ptrs
	lda #$ff
	sta stream_room

	; DYN_BASE < heap_top
	lda #<DYN_BASE
	cmp heap_top
	lda #>DYN_BASE
	sbc heap_top+1
	bcs .ll_fail
	jsr load_irq_off
	clc
	rts
.ll_fail
	jsr load_irq_off
	sec
	rts

; --- per-room pose streaming ----------------------------------------------
; At most ROOM_MAX_TYPES (2) fused AI/pose/SFX banks below map_base. Orphans
; stay loaded when the new room is a subset (AB→A keeps B for a cheap
; double-back). A missing type resets the bank stack and reloads the active
; room set. Pose data is draw-only (cube.asm filters en_room).
;
; Bank: QAI1 header, reloc records, optional code, then pose payload.
; Pose: [n_stored][n_logical][pose_map…][gx…][gy…][gz…]
;       [cue x CUE_N: sight,wince,melee,shoot,death; $FF none]
;       [evt_count] {logical_frame,id}*

; Distinct types in room_idx → need0/need1 ($FF = empty). Cap 2 by tooling.
collect_room_need
	lda #$ff
	sta need0
	sta need1
	ldx #0
.crn_lp
	cpx map_nenemies
	bcs .crn_rts
	lda en_state,x
	cmp #EN_GONE				; dead and finished: bank never read again
	beq .crn_n
	+lda_mx en_room
	cmp room_idx
	bne .crn_n
	+lda_mx en_type
	cmp need0
	beq .crn_n
	cmp need1
	beq .crn_n
	ldy need0
	cpy #$ff
	bne .crn_slot1
	sta need0
	jmp .crn_n
.crn_slot1
	sta need1
.crn_n
	inx
	jmp .crn_lp
.crn_rts
	rts

; C=0 if every needed type is already resident (orphans OK — AB→A is free).
room_need_resident
	ldy need0
	cpy #$ff
	beq .rnr1
	lda pose_map_hi,y
	beq .rnr_no
.rnr1
	ldy need1
	cpy #$ff
	beq .rnr_yes
	lda pose_map_hi,y
	beq .rnr_no
.rnr_yes
	clc
	rts
.rnr_no
	sec
	rts

; Mark every type as not-resident. MUST run before the first residency test of
; a level — otherwise BSS garbage looks like live banks.
clear_pose_ptrs
	ldx #0
	txa
.cpp
	sta enemy_gx_lo,x
	sta enemy_gx_hi,x
	sta enemy_gy_lo,x
	sta enemy_gy_hi,x
	sta enemy_gz_lo,x
	sta enemy_gz_hi,x
	sta pose_map_lo,x
	sta pose_map_hi,x
	sta enemy_sfx_evt_lo,x
	sta enemy_sfx_evt_hi,x
	sta AI_ENTRY_LO,x
	sta AI_ENTRY_HI,x
	sta AI_BANK_LO,x
	sta AI_BANK_HI,x
	sta skel_nv,x
	sta skel_ne,x
	sta skel_base_lo,x
	sta skel_base_hi,x
	inx
	cpx #ENEMY_NTYPES
	bcc .cpp
	lda #$ff
	sta meta_slot_type
	sta meta_slot_type+1
	jmp unbind_streamed_sfx

; A = type or $FF. Load if absent. C=0 ok, C=1 fail.
load_pose_if_needed
	cmp #$ff
	beq .lpi_ok
	tay
	lda pose_map_hi,y
	bne .lpi_ok
	sty load_type
	lda enemy_size_lo,y
	ora enemy_size_hi,y
	beq .lpi_err
	lda enemy_size_lo,y
	pha
	lda enemy_size_hi,y
	tay
	pla
	jsr heap_alloc
	bcs .lpi_err
	ldy load_type
	lda en_name_lo,y
	tax
	lda en_name_hi,y
	tay
	jsr LoadPrg
	bcs .lpi_err
	jsr patch_enemy_bank
	bcs .lpi_err
.lpi_ok
	clc
	rts
.lpi_err
	sec
	rts

; A missing type invalidates the room cache. Drop all banks and reload the
; active room's set; this avoids relocating already-patched executable banks.
; Only reached when need ⊈ resident, so at least one LoadPrg runs.
stream_room_enemies
	jsr clear_pose_ptrs
	lda map_base
	sta heap_top
	lda map_base+1
	sta heap_top+1
	lda need0
	jsr load_pose_if_needed
	bcs .sre_err
	lda need1
	jsr load_pose_if_needed
	bcs .sre_err
	jsr rebind_streamed_sfx
	clc
	rts
.sre_err
	sec
	rts

; After movement, before draw_enemies. AB→A keeps orphans and skips the swap.
; Disk via LoadPrg (CLI on KERNAL $FFD5). load_irq_off first — sei is not enough.
maybe_stream_room
	lda room_idx
	cmp stream_room
	bne .msr_need
	rts
.msr_need
	jsr init_rockets
	jsr collect_room_need
	jsr room_need_resident
	bcc .msr_mark

	jsr load_irq_off
	jsr stream_room_enemies
	bcs .msr_fail
	jsr apply_room_palette
	jsr setup_weapon
	jsr a8_nmi_on
	jmp .msr_mark

.msr_mark
	lda room_idx
	sta stream_room
	rts
.msr_fail
	jmp load_fail_hang

; Parse QAI1 at load_dest: magic, sizes, pose/code bases, reloc delta.
; Leaves src_ptr at load_dest. C=0 ok, C=1 malformed.
patch_ai_open
	lda load_dest
	sta src_ptr
	lda load_dest+1
	sta src_ptr+1
	ldy #0
.pai_mag
	lda (src_ptr),y
	cmp ai_bank_magic,y
	bne .pai_bad
	iny
	cpy #4
	bcc .pai_mag

	ldy #AIH_CODE_SIZE
	lda (src_ptr),y
	sta bind_n
	iny
	lda (src_ptr),y
	sta map_sv_a
	ldy #AIH_RELOC_N
	lda (src_ptr),y
	sta ai_reloc_nlo
	iny
	lda (src_ptr),y
	sta ai_reloc_nhi
	ldy #AIH_MAP_N
	lda (src_ptr),y
	sta ai_map_nlo
	iny
	lda (src_ptr),y
	sta ai_map_nhi

	ldy #AIH_POSE_OFF
	clc
	lda (src_ptr),y
	adc load_dest
	sta ai_pose_lo
	iny
	lda (src_ptr),y
	adc load_dest+1
	sta ai_pose_hi
	sec
	lda ai_pose_lo
	sbc bind_n
	sta ai_code_lo
	lda ai_pose_hi
	sbc map_sv_a
	sta ai_code_hi
	sec
	lda ai_code_lo
	sbc #<AI_LINK_BASE
	sta ai_delta_lo
	lda ai_code_hi
	sbc #>AI_LINK_BASE
	sta ai_delta_hi
	clc
	rts
.pai_bad
	sec
	rts

ai_bank_magic
	!byte AI_BANK_MAGIC0, AI_BANK_MAGIC1, AI_BANK_MAGIC2, AI_BANK_MAGIC3

; Header entry → dst_ptr (0,0 if $ffff). src_ptr must be load_dest.
patch_ai_resolve_entry
	ldy #AIH_ENTRY
	lda (src_ptr),y
	sta dst_ptr
	iny
	lda (src_ptr),y
	sta dst_ptr+1
	cmp #$ff
	bne .pre_rel
	lda dst_ptr
	cmp #$ff
	bne .pre_rel
	lda #0
	sta dst_ptr
	sta dst_ptr+1
	rts
.pre_rel
	clc
	lda dst_ptr
	adc load_dest
	sta dst_ptr
	lda dst_ptr+1
	adc load_dest+1
	sta dst_ptr+1
	rts

; Internal relocs then MAP_SMC patches. Crush banks have map_n=0.
patch_ai_records
	clc
	lda load_dest
	adc #AIH_SIZE
	sta src_ptr
	lda load_dest+1
	adc #0
	sta src_ptr+1
.par_rel
	lda ai_reloc_nlo
	ora ai_reloc_nhi
	beq .par_map
	jsr .par_record_dst
	ldy #0
	clc
	lda (dst_ptr),y
	adc ai_delta_lo
	sta (dst_ptr),y
	iny
	lda (dst_ptr),y
	adc ai_delta_hi
	sta (dst_ptr),y
	jsr .par_dec_rel
	jmp .par_rel
.par_map
	lda ai_map_nlo
	ora ai_map_nhi
	beq .par_ok
	jsr .par_record_dst
	ldy #0
	lda (dst_ptr),y
	sta ai_field
	lda src_ptr
	sta reloc_base
	lda src_ptr+1
	sta reloc_base+1
	lda ai_field
	asl
	clc
	adc #<room_x
	sta src_ptr
	lda #>room_x
	adc #0
	sta src_ptr+1
	ldy #0
	lda (src_ptr),y
	sta (dst_ptr),y
	iny
	lda (src_ptr),y
	sta (dst_ptr),y
	lda reloc_base
	sta src_ptr
	lda reloc_base+1
	sta src_ptr+1
	jsr .par_dec_map
	jmp .par_map
.par_record_dst
	ldy #0
	lda (src_ptr),y
	clc
	adc load_dest
	sta dst_ptr
	iny
	lda (src_ptr),y
	adc load_dest+1
	sta dst_ptr+1
	clc
	lda src_ptr
	adc #2
	sta src_ptr
	bcc +
	inc src_ptr+1
+
	rts
.par_dec_rel
	lda ai_reloc_nlo
	bne +
	dec ai_reloc_nhi
+
	dec ai_reloc_nlo
	rts
.par_dec_map
	lda ai_map_nlo
	bne +
	dec ai_map_nhi
+
	dec ai_map_nlo
	rts
.par_ok
	rts

; Bind a fused QAI1 bank at load_dest. C=0 ok, C=1 malformed.
patch_enemy_bank
	jsr patch_ai_open
	bcs .pab_bad
	ldx load_type
	lda load_dest
	sta AI_BANK_LO,x
	lda load_dest+1
	sta AI_BANK_HI,x
	jsr patch_ai_resolve_entry
	ldx load_type
	lda dst_ptr
	sta AI_ENTRY_LO,x
	lda dst_ptr+1
	sta AI_ENTRY_HI,x
	jsr patch_ai_records
	lda ai_pose_lo
	sta load_dest
	lda ai_pose_hi
	sta load_dest+1
	jsr skel_bind_prefix
	jsr copy_meta_row
	jsr patch_enemy_gx
	ldx load_type
	lda AI_BANK_LO,x
	sta load_dest
	lda AI_BANK_HI,x
	sta load_dest+1
	clc
	rts
.pab_bad
	sec
	rts

; A=command, X=enemy index, Y=type. No entry means no-op.
ai_invoke
	sta ai_cmd
	lda AI_ENTRY_HI,y
	beq .aiv_rts
	sta .aiv_call+2
	lda AI_ENTRY_LO,y
	sta .aiv_call+1
	lda ai_cmd
.aiv_call
	jsr $ffff
.aiv_rts
	rts

; Pose prefix when the QAI1 flags bit is set. Advances load_dest past it.
; X clobbered. load_type = enemy type.
skel_bind_prefix
	ldx load_type
	lda AI_BANK_LO,x
	sta src_ptr
	lda AI_BANK_HI,x
	sta src_ptr+1
	ldy #AIH_FLAGS
	lda (src_ptr),y
	and #1
	bne .sbp_on
	lda #0
	sta skel_nv,x
	sta skel_ne,x
	sta skel_base_lo,x
	sta skel_base_hi,x
	rts
.sbp_on
	lda load_dest
	sta src_ptr
	sta skel_base_lo,x
	lda load_dest+1
	sta src_ptr+1
	sta skel_base_hi,x
	ldy #2
	lda (src_ptr),y
	sta skel_nv,x
	iny
	lda (src_ptr),y
	sta skel_ne,x
	ldy #0
	lda (src_ptr),y
	sta nlo
	iny
	lda (src_ptr),y
	sta nhi
	clc
	lda load_dest
	adc nlo
	sta load_dest
	lda load_dest+1
	adc nhi
	sta load_dest+1
	rts

; Y * skel_mul_n → nlo:nhi. Y destroyed. X preserved.
skel_mul_ya
	lda #0
	sta nlo
	sta nhi
	cpy #0
	beq .sm_rts
.sm_lp
	clc
	lda nlo
	adc skel_mul_n
	sta nlo
	bcc +
	inc nhi
+
	dey
	bne .sm_lp
.sm_rts
	rts

; Pose at load_dest is [META_ROW][n_stored][n_logical]… after the skel prefix.
; Copy the row into the free slot and advance load_dest past it.
copy_meta_row
	lda load_dest
	sta src_ptr
	lda load_dest+1
	sta src_ptr+1
	ldx #0
	lda meta_slot_type
	cmp #$ff
	beq .cmr_slot
	ldx #1
.cmr_slot
	lda load_type
	sta meta_slot_type,x
	stx meta_scratch
	ldy #0
	lda (src_ptr),y
	sta enemy_stand_start,x
	iny
	lda (src_ptr),y
	sta enemy_stand_len,x
	iny
	lda (src_ptr),y
	sta enemy_alert_start,x
	iny
	lda (src_ptr),y
	sta enemy_alert_len,x
	iny
	lda (src_ptr),y
	sta enemy_run_start,x
	iny
	lda (src_ptr),y
	sta enemy_run_len,x
	iny
	lda (src_ptr),y
	sta enemy_walk_start,x
	iny
	lda (src_ptr),y
	sta enemy_walk_len,x
	iny
	lda (src_ptr),y
	sta enemy_attack_start,x
	iny
	lda (src_ptr),y
	sta enemy_attack_len,x
	iny
	lda (src_ptr),y
	sta enemy_pain_n,x
	iny
	lda #<enemy_pain_start
	sta dst_ptr
	lda #>enemy_pain_start
	sta dst_ptr+1
	jsr .cmr_quad
	lda #<enemy_pain_len
	sta dst_ptr
	lda #>enemy_pain_len
	sta dst_ptr+1
	jsr .cmr_quad
	ldx meta_scratch
	lda (src_ptr),y
	sta enemy_death_n,x
	iny
	lda #<enemy_death_start
	sta dst_ptr
	lda #>enemy_death_start
	sta dst_ptr+1
	jsr .cmr_quad
	lda #<enemy_death_len
	sta dst_ptr
	lda #>enemy_death_len
	sta dst_ptr+1
	jsr .cmr_quad
	ldx meta_scratch
	lda (src_ptr),y
	sta enemy_range,x
	iny
	lda (src_ptr),y
	sta enemy_pain_chance,x
	iny
	lda (src_ptr),y
	sta enemy_fire_frame,x
	iny
	lda (src_ptr),y
	sta enemy_class,x
	iny
	lda (src_ptr),y
	sta enemy_nframes,x
	iny
	lda (src_ptr),y
	sta enemy_block_r,x
	iny
	lda #<enemy_sv_start
	sta dst_ptr
	lda #>enemy_sv_start
	sta dst_ptr+1
	jsr .cmr_oct
	lda #<enemy_sv_len
	sta dst_ptr
	lda #>enemy_sv_len
	sta dst_ptr+1
	jsr .cmr_oct
	ldx meta_scratch
	lda (src_ptr),y
	sta enemy_melee_start,x
	iny
	lda (src_ptr),y
	sta enemy_melee_len,x
	iny
	lda (src_ptr),y
	sta enemy_melee_frame,x
	lda meta_scratch
	asl
	tax
	iny
	lda (src_ptr),y
	sta enemy_sph_v,x
	iny
	lda (src_ptr),y
	sta enemy_sph_v+1,x
	iny
	lda (src_ptr),y
	sta enemy_sph_r,x
	iny
	lda (src_ptr),y
	sta enemy_sph_r+1,x
	clc
	lda load_dest
	adc #META_ROW
	sta load_dest
	bcc +
	inc load_dest+1
+
	rts

; Y = first of 4 row bytes (advanced by 4). dst_ptr = dest table. Slot in meta_scratch.
.cmr_quad
	lda meta_scratch
	asl
	asl
	sta nlo
	ldx #4
.cmr_q
	lda (src_ptr),y
	sty nhi
	ldy nlo
	sta (dst_ptr),y
	inc nlo
	ldy nhi
	iny
	dex
	bne .cmr_q
	rts

; Y = first of SV_MAX row bytes (advanced by SV_MAX). dst_ptr = dest table. Slot in meta_scratch.
; (cube.asm sv_var_off asserts SV_MAX = 8; SV_MAX is not defined yet at this point.)
.cmr_oct
	lda meta_scratch
	asl
	asl
	asl
	sta nlo
	ldx #SV_MAX
.cmr_o
	lda (src_ptr),y
	sty nhi
	ldy nlo
	sta (dst_ptr),y
	inc nlo
	ldy nhi
	iny
	dex
	bne .cmr_o
	rts

; dest in load_dest; type in load_type. Meta row already consumed.
; Pose: [n_stored][n_logical][pose_map…][gx…][gy…][gz…][cues][clip events]
patch_enemy_gx
	lda load_dest
	sta src_ptr
	lda load_dest+1
	sta src_ptr+1
	ldy load_type
	clc
	lda load_dest
	adc #2
	sta pose_map_lo,y
	lda load_dest+1
	adc #0
	sta pose_map_hi,y
	ldy #1
	lda (src_ptr),y			; n_logical
	ldy load_type
	clc
	adc pose_map_lo,y		; gx = dest+2+n_logical
	sta enemy_gx_lo,y
	lda pose_map_hi,y
	adc #0
	sta enemy_gx_hi,y
	jsr slot_of_y
	lda enemy_nframes,y
	tay
	ldx load_type
	jsr frame_stride
	ldy load_type
	clc
	lda enemy_gx_lo,y
	adc nlo
	sta enemy_gy_lo,y
	lda enemy_gx_hi,y
	adc nhi
	sta enemy_gy_hi,y
	clc
	lda enemy_gy_lo,y
	adc nlo
	sta enemy_gz_lo,y
	lda enemy_gy_hi,y
	adc nhi
	sta enemy_gz_hi,y
	rts

; Stop streamed SID voices, zero their table slots, bind every resident type.
rebind_streamed_sfx
	jsr stop_streamed_sfx
	jsr unbind_streamed_sfx
	ldx #0
.rsx_lp
	lda pose_map_hi,x
	beq .rsx_n
	txa
	pha
	jsr bind_type_sfx
	pla
	tax
.rsx_n
	inx
	cpx #ENEMY_NTYPES
	bcc .rsx_lp
	rts

; A = type. Cue block follows gz. Point enemy_sfx_evt_*[type] at it.
bind_type_sfx
	sta map_sv_y
	tay
	lda pose_map_hi,y
	bne .bts_go
	rts
.bts_go
	jsr slot_of_y
	lda enemy_nframes,y
	tay
	ldx map_sv_y
	jsr frame_stride
	ldy map_sv_y
	clc
	lda enemy_gz_lo,y
	adc nlo
	sta enemy_sfx_evt_lo,y
	lda enemy_gz_hi,y
	adc nhi
	sta enemy_sfx_evt_hi,y
	rts

; Walk packed SoA at map_base; fill counts, spawn bytes, and field pointers.
; Overlay at load_dest+OVERLAY_OFF binds columns then patches SMC operands.
bind_map
	lda map_base
	sta src_ptr
	lda map_base+1
	sta src_ptr+1
	ldy #0
.bm_hdr
	lda (src_ptr),y
	sta map_nrooms,y
	iny
	cpy #23
	bne .bm_hdr

	clc
	lda map_base
	adc #23
	sta map_name
	lda map_base+1
	adc #0
	sta map_name+1

	ldy #23
.bm_nm
	lda (src_ptr),y
	beq .bm_nm0
	iny
	bne .bm_nm
.bm_nm0
	iny					; skip NUL
.bm_vb
	lda (src_ptr),y		; enter verb, NUL-terminated
	beq .bm_vb0
	iny
	bne .bm_vb
.bm_vb0
	iny					; skip NUL
	tya
	clc
	adc map_base
	sta bind_cur
	lda map_base+1
	adc #0
	sta bind_cur+1

	clc
	lda load_dest
	adc #<OVERLAY_OFF
	sta .bm_ov+1
	lda load_dest+1
	adc #>OVERLAY_OFF
	sta .bm_ov+2
	clc
	lda load_dest
	adc #<BIND_TAB_OFF
	pha
	lda load_dest+1
	adc #>BIND_TAB_OFF
	tay
	pla
.bm_ov
	jsr $ffff
	php
	; bind_cur -> tune block: length word (counts itself), tune bytes, then the text.
	lda bind_cur
	sta src_ptr
	lda bind_cur+1
	sta src_ptr+1
	ldy #1
	lda (src_ptr),y
	tax					; length hi
	dey
	clc
	lda (src_ptr),y
	adc bind_cur
	sta map_text
	txa
	adc bind_cur+1
	sta map_text+1
	lda (src_ptr),y
	cmp #3					; C = has tune bytes (lo >= 3) ...
	txa
	bne .bm_tune				; ... or a length past 255
	bcs .bm_tune
	sta map_tune+1				; none: hi 0
	beq .bm_tdone
.bm_tune
	clc
	lda bind_cur
	adc #2
	sta map_tune
	lda bind_cur+1
	adc #0
	sta map_tune+1
.bm_tdone
	plp
	rts

; Restore ZP clobbered by KERNAL LOAD (mesh/edge ptrs, key latch).
game_zp_init
	lda #0
	sta keys
	sta anim_acc_l
	sta anim_acc_h
	sta mesh_nv
	sta mesh_ne
	lda #<ident_col
	sta edge_ptr
	lda #>ident_col
	sta edge_ptr+1
	lda #<ident_col
	sta edge_b
	lda #>ident_col
	sta edge_b+1
	rts

; Player died (take_damage, hp = 0): main keeps running the world (enemies, rockets, fx) but
; skips input, movement and triggers; the eye drops to the floor and bounces (death_cam). Once
; the scream has finished and the bounce has settled, hold 1s, then restart the map.
; stamp_view and hud_ability key off player_hp = 0 (no gear drawn, HUD "dead").
PL_DEATH_WAIT_MS	= 1000

; Called once from take_damage. Airborne: the eye keeps its vertical velocity (fall_v*).
death_begin
	lda #0
	sta death_wait_l
	sta death_wait_h
	lda pl_falling
	bne .db_rts
	sta fall_vl			; A = 0
	sta fall_vh
	sta fall_acc
	lda #1
	sta pl_falling			; death cam in motion; 0 = settled on the floor
.db_rts
	rts

; Main's update half while dead.
death_tick
	jsr proc_update
	jsr update_rockets
	jsr update_barrel_chain
	jsr update_status
	jsr enemies_update
	jsr tick_all_fx
	jsr death_cam
	lda sfx_q_len
	bne .dt_rts
	lda sfx_index
	bpl .dt_rts
	lda pl_falling			; bounce still going
	bne .dt_rts
	clc
	lda death_wait_l
	adc dt_ms
	sta death_wait_l
	lda death_wait_h
	adc dt_msh
	sta death_wait_h
	cmp #>PL_DEATH_WAIT_MS
	bcc .dt_rts
	bne death_restart
	lda death_wait_l
	cmp #<PL_DEATH_WAIT_MS
	bcs death_restart
.dt_rts
	rts

death_restart
	ldx #$ff
	txs
	sei
	jsr reset_loadout
	lda #QSO_DIED				; back to the landing: bits, contracts, shop; RECALL has the map
	jsr qs_call
	jsr restart_level
	bcc .dw_ok
	jmp load_fail_hang
.dw_ok
	jmp main

; Eye falls to floor_y + 1 and bounces: DEATH_G per FALL_TICK_MS tick, each landing keeps half
; the speed, settled below DEATH_V_MIN. fall_vl/vh = 8.8 velocity (+ = down), fall_acc = ms left over.
death_cam
	lda pl_falling
	beq .dc_rts
	clc
	lda fall_acc
	adc dt_ms
	sta proc_tmp0
	lda #0
	adc dt_msh
	sta proc_tmp1
.dc_tick
	sec
	lda proc_tmp0
	sbc #FALL_TICK_MS
	tax
	lda proc_tmp1
	sbc #0
	bcc .dc_done
	sta proc_tmp1
	stx proc_tmp0
	clc
	lda fall_vl
	adc #DEATH_G
	sta fall_vl
	lda fall_vh
	adc #0
	sta fall_vh
	sec
	lda cam_yl
	sbc fall_vl
	sta cam_yl
	lda cam_yh
	sbc fall_vh
	sta cam_yh
	lda fall_vh
	bmi .dc_tick			; rising
	ldx floor_y
	cpx cam_yh
	bcc .dc_tick			; eye still above floor + 1
	inx
	stx cam_yh			; land at floor_y + 1.0
	lda #0
	sta cam_yl
	lsr fall_vh			; v = -v / 2
	ror fall_vl
	lda fall_vh
	bne .dc_bounce
	lda fall_vl
	cmp #DEATH_V_MIN
	bcs .dc_bounce
	lda #0
	sta pl_falling			; settled
.dc_rts
	rts
.dc_bounce
	sec
	lda #0
	sbc fall_vl
	sta fall_vl
	lda #0
	sbc fall_vh
	sta fall_vh
	jmp .dc_tick
.dc_done
	lda proc_tmp0
	sta fall_acc
	rts

; In-play reload: keep HP / ammo / weapons. C=0 ok.
restart_level
	lda #1
	sta load_in_play
	jsr LoadLevel
	lda #0
	sta load_in_play
	bcs .rl_fail
	jsr play_up1
	jsr init_weapon_hw
	jsr setup_weapon
	jsr play_up2
	clc
.rl_fail
	rts

; Play bring-up shared by start and restart_level. I=1 on return.
play_up1
	sei

	lda #PORTB_MAIN
	sta $d301

	jsr game_zp_init
	jsr init_vic
	jsr init_irq
	jsr prof_init
	jmp play_sound_init

; Charsets, HUD, world. Ends with CLI (room_idx valid: pulls its poses).
play_up2
	jsr mulset_init
	jsr world_init
	lda #QSO_RECALL				; the state this map was left in
	jsr qs_call
	jsr bty_apply
	jsr maybe_stream_room
	jsr init_hud
	jsr hud_ammo
	jsr hud_keys
	jmp a8_nmi_on

; Map-arrival cutscene. cut_has (cut_maps.asm, tools/gencutscene.py) flags the maps that ship
; one. The player is the bank-0 overlay CUT<letter> (a8cutscene.asm + that map's baked data),
; loaded over the empty static block on demand; a failed load just skips the cutscene.
; Called first thing in enter_card: NMI on, den_arm 1 (view blank until a frame is published).
; The overlay's rts returns to enter_card.
cut_arrive
	ldx level_num
	dex
	cpx #MAP_NLEVELS
	bcs .ca_rts
	lda cut_has,x
	beq .ca_rts
	jsr load_irq_off
	jsr FormatDosName			; MAP<letter>; only the first three characters change
	lda #'C'
	sta level_dos_name
	lda #'U'
	sta level_dos_name + 1
	lda #'T'
	sta level_dos_name + 2
	lda #<CUT_BASE
	sta load_dest
	lda #>CUT_BASE
	sta load_dest+1
	ldx #<level_dos_name
	ldy #>level_dos_name
	jsr LoadPrg
	bcs .ca_fail
	lda portb_cur				; PORTB_PLAY: the overlay is in bank 0
	sta $d301
	jsr a8_nmi_on
	jmp CUT_BASE
.ca_fail
	lda portb_cur
	sta $d301
	jmp a8_nmi_on
.ca_rts
	rts

; One cutscene item for the overlay (a8cutscene.asm): A = item slot, Y = scale shift, ent_rot and
; org_x/y/z (8.8 world) set. This is draw_pickup_mesh / fill_item_verts with the 8.8 origin of
; crack_xform. The e_enter .. e_leave bracket is here because the bank-0 overlay cannot run while
; the window shows main RAM.
cut_draw_item
	sty item_scale_shl
	pha
	jsr load_view_trig
	pla
	jsr e_enter
	cmp #ITEM_DOOR_BASE
	bcc .cd_slot
	lda #0
.cd_slot
	tay
	lda item_nv,y
	bne .cd_nv
	ldy #TH_BOOST_PACK
.cd_nv
	lda #0
	sta rot1				; no door scale (as fill_item_verts)
	sty item_slot_cur
	jsr E_ITEM_SLOT
	ldx #0
	jsr xform_world_vert88
	lda org_yh				; xform_item_cam takes the item height from box_y (integer part)
	sta box_y
	lda item_scale_shl			; item_big_shl scales the mesh from th_draw_fl bits 6-7
	lsr
	ror
	ror
	sta th_draw_fl
	jsr xform_item_cam
	lda #0					; live only inside the transform, as fill_item_verts leaves it
	sta th_draw_fl
	ldx mesh_nv				; ... so the 8.8 fraction goes on after
.cd_fy
	dex
	bmi .cd_fd
	clc
	lda CAM_Y,x
	adc org_yl
	sta CAM_Y,x
	bcc .cd_fy
	inc CAM_YH,x
	jmp .cd_fy
.cd_fd
	jsr stroke_mesh
	jsr item_spheres
	jmp e_leave

; "entering" / map name, centered, for ENTER_HOLD_MS. NMI is on and
; den_arm is 1. Death and quickload do not call this.
ENTER_HOLD_MS	= 2000

enter_card
	jsr cut_arrive
	jsr hud_enter_rows
	lda #$70
	sta enter_dl_rem
	lda #<enter_dl
	sta dl_top+2
	lda #>enter_dl
	sta dl_top+3
	lda #2
	sta den_arm
	lda #0
	sta enter_wait_l
	sta enter_wait_h
.ec_hold
	lda frame_flag
.ec_wf
	cmp frame_flag
	beq .ec_wf
	clc
	lda enter_wait_l
	adc sample_ms
	sta enter_wait_l
	lda enter_wait_h
	adc #0
	sta enter_wait_h
	cmp #>ENTER_HOLD_MS
	bcc .ec_hold
	bne .ec_blank
	lda enter_wait_l
	cmp #<ENTER_HOLD_MS
	bcc .ec_hold
.ec_blank
	; Scroll the card up to the HUD's top two rows. Blank lines left after dl_top's 8
	; are R (104 -> 8, 4 per frame): enter_dl_rem holds ((R-1) & 7) + 1 of them and the
	; JMP enters the run of $70s (R-1)/8 bytes from its end. enter_wait_l = R, _h = scratch.
	lda #104
	sta enter_wait_l
.ec_sc
	lda frame_flag
.ec_sw
	cmp frame_flag
	beq .ec_sw
	lda enter_wait_l
	sec
	sbc #4
	cmp #8
	bcs .ec_rok
	lda #8
.ec_rok
	sta enter_wait_l
	sec
	sbc #1
	pha
	and #7
	asl
	asl
	asl
	asl
	sta enter_dl_rem
	pla
	lsr
	lsr
	lsr
	sta enter_wait_h
	lda #<enter_dl_rem
	sec
	sbc enter_wait_h
	sta dl_top+2
	lda #>enter_dl_rem
	sbc #0
	sta dl_top+3
	lda enter_wait_l
	cmp #8
	bne .ec_sc
	jsr init_hud			; row 0 verb -> "Nebula Skip"; row 1 map name stays
	ldx #10
.ec_ns
	lda frame_flag
.ec_nw
	cmp frame_flag
	beq .ec_nw
	dex
	bne .ec_ns
	lda #1
	sta den_arm
	lda frame_flag
.ec_bf
	cmp frame_flag
	beq .ec_bf
	lda #<DL
	sta dl_top+2
	lda #>DL
	sta dl_top+3
	jsr init_hud
	jsr hud_ammo
	jsr hud_keys
	lda #0
	sta $d40e				; NMI off: sei does not block it
	tax
.ec_z
	sta in_fwd,x
	inx
	cpx #12					; in_fwd .. in_turn_r
	bcc .ec_z
	sta mouse_turn
	sta mouse_turn_h
	lda vbi_count_l
	sta vbi_last_l
	lda vbi_count_h
	sta vbi_last_h
	jmp a8_nmi_on


next_level
	ldx level_num
	inx
	cpx #MAP_NLEVELS+1
	bcs episode_done
	jsr go_map
	bcs episode_done
	rts

episode_done
	lda #1
	sta game_complete
	jmp REBOOT_STUB

install_reboot_stub
	lda #$4c
	sta REBOOT_STUB
	lda #<reboot_game
	sta REBOOT_STUB+1
	lda #>reboot_game
	sta REBOOT_STUB+2
	rts

; Reload boot (nebula) and re-enter menu.
reboot_game

	jmp a8_reboot_menu


load_fail_hang

	lda #$42
	sta $d01a

.lfh
	jmp .lfh
