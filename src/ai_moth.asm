; Streamed Slag moth. Hovers at its placed height and crosses gaps (enemy_floor_ok
; keeps en_y for ENT_MOTH). Inside MOTH_HOLD_R with a clear shot it stops closing and
; sidesteps between fireballs. No melee. Falls to the floor below when it dies.
; Movement and hold are Quake64's Scrag (ai_scrag.asm). Linked at AI_LINK_BASE.
!cpu 6502
!to "../enemies/ai_moth.bin", plain
!source "mem.asm"
!source "zp.asm"
!source "map_counts.asm"
!source "mapacc.asm"
!source "map_bss.asm"
!source "enemy_data.asm"
!source "ai_game_syms.asm"

*= AI_LINK_BASE
ai_moth_entry
	cmp #AI_CMD_FIRE
	bne +
	jmp .throw
+
	cmp #AI_CMD_ATTACK_END
	bne +
	jmp .attack_end
+
	cmp #AI_CMD_DYING_STEP
	bne +
	jmp .dying_step
+
	cmp #AI_CMD_APPROACH_MOVE
	beq .approach_move
	cmp #AI_CMD_APPROACH_ATTACK
	beq .approach_attack
	cmp #AI_CMD_APPROACH_ENTER
	beq .approach_enter
	rts

; In the hold: keep to a side of the player. Outside it: close along en_dir.
.approach_move
	jsr .in_hold
	bcc .mv
	jsr .hold_dir
.mv
	ldx enemy_idx
	clc
	lda en_step,x
	adc dt_ms
	sta en_step,x
	lda en_step_h,x
	adc dt_msh
	sta en_step_h,x
.slp
	lda en_step_h,x
	cmp #>DOOM_STEP_MS
	bcc .done
	bne .go
	lda en_step,x
	cmp #<DOOM_STEP_MS
	bcc .done
.go
	sec
	lda en_step,x
	sbc #<DOOM_STEP_MS
	sta en_step,x
	lda en_step_h,x
	sbc #>DOOM_STEP_MS
	sta en_step_h,x
	jsr enemy_try_step
	ldx enemy_idx
	jmp .slp
.done
	lda #AI_AP_STAND
	rts

; Fireball only: one in the air at a time, and only down a clear line.
.approach_attack
	jsr .fireball_live
	bcs .aa_rts
	jsr enemy_shot_clear
	bcc .aa_rts
	ldx enemy_idx
	lda #1
	sta atk_kind,x			; cube.asm: muzzle on the throw
	jmp enemy_enter_demon_attack
.aa_rts
	rts

; Inside the hold, start on a side. Else head for the player.
.approach_enter
	ldx enemy_idx
	lda #0
	sta en_timer,x
	sta en_timer_h,x
	jsr .in_hold
	bcc +
	jsr .roll_side
	bcs .ae_rts
+
	jmp select_dodge_dir
.ae_rts
	rts

; MOTH_ATK_MS + 0-511.
.attack_end
	jsr enemy_enter_approach
	ldx enemy_idx
	jsr rnd8
	and #1
	clc
	adc #>MOTH_ATK_MS
	sta en_timer_h,x
	jsr rnd8
	clc
	adc #<MOTH_ATK_MS
	sta en_timer,x
	bcc +
	inc en_timer_h,x
+
	rts

; Drop (en_y - floor) / frames_left so the last death frame lands on the floor.
.dying_step
	ldx enemy_idx
	+lda_mx en_x
	sta col_x
	+lda_mx en_z
	sta col_z
	+lda_mx en_y
	sta fb_probe_y
	+ldy_mx en_room
	jsr floor_below_y
	bcc .ds_rts
	ldx enemy_idx
	+lda_mx en_y
	cmp proc_tmp2
	beq .ds_rts
	bcc .ds_rts
	sec
	sbc proc_tmp2
	pha
	lda en_frame,x
	jsr pain_var_off
	sta rot1
	lda enemy_death_len,y
	sec
	sbc rot1
	beq +
	bcs .ds_n
+
	lda #1
.ds_n
	sta dlo
	pla
	sta div_n0
	lda #0
	sta div_n1
	sta div_n2
	jsr div24u8
	ldx enemy_idx
	+lda_mx en_y
	sec
	sbc div_n0
	bcc .ds_clamp
	cmp proc_tmp2
	bcs .ds_store
.ds_clamp
	lda proc_tmp2
.ds_store
	+sta_mx en_y
.ds_rts
	rts

; C=1 if Chebyshev <= MOTH_HOLD_R and the shot line is clear.
.in_hold
	jsr enemy_chebyshev
	cmp #MOTH_HOLD_R + 1
	bcc +
	clc
	rts
+
	jmp enemy_shot_clear

; Already heading for a side: keep it. Else roll one.
.hold_dir
	jsr .side_pair
	ldx enemy_idx
	lda en_dir,x
	cmp ai_dirtry
	beq .hd_rts
	cmp ai_dirtry+1
	beq .hd_rts
	jmp .roll_side
.hd_rts
	rts

; Random side into en_dir. C=1 if one probed clear; both blocked leaves en_dir.
.roll_side
	jsr .side_pair
	jsr rnd8
	bmi .rs_try
	lda ai_dirtry
	ldx ai_dirtry+1
	sta ai_dirtry+1
	stx ai_dirtry
.rs_try
	lda ai_dirtry
	jsr enemy_probe_dir
	bcs .rs_set
	lda ai_dirtry+1
	jsr enemy_probe_dir
	bcc .hd_rts
.rs_set
	ldx enemy_idx
	lda ai_probe
	jsr enemy_set_geom
	sec
	rts

; ai_dirtry / +1 = the two cardinals across the line to the player.
.side_pair
	ldx enemy_idx
	lda cam_xh
	sec
	+sbc_mx en_x
	bpl +
	eor #$ff
	clc
	adc #1
+
	sta dodge_dx
	lda cam_zh
	sec
	+sbc_mx en_z
	bpl +
	eor #$ff
	clc
	adc #1
+
	sta dodge_dz
	ldx #0				; |dz| < |dx|: player is east/west, sides are +Z/-Z
	cmp dodge_dx
	bcc +
	ldx #2				; else sides are +X/-X
+
	stx ai_dirtry
	txa
	ora #4
	sta ai_dirtry+1
	rts

; One fireball at the player's chest.
.throw
	jsr .fireball_live
	bcs .throw_rts
	ldx enemy_idx
	stx obj_i
	+lda_mx en_type
	sta ent_type
	ldy #RKT_WRIST_L
	jsr ent_vert_world
	lda org_yh
	pha
	ldy #RKT_WRIST_R
	jsr ent_vert_world
	pla
	cmp org_yh
	bcc .fire_hand
	beq .fire_hand
	ldy #RKT_WRIST_L
	jsr ent_vert_world
.fire_hand
	jsr rkt_alloc
	bcc .throw_rts
	stx obj_i
	lda cam_xh
	sec
	sbc org_xh
	sta rot0
	lda cam_zh
	sec
	sbc org_zh
	sta rot1
	jsr atan2_yaw
	sta rot2
	ldx obj_i
	lda #RKT_OWN_EN
	jsr rkt_fill_slot
	ldx obj_i
	lda #RKT_F_FIREBALL
	sta gr_flags,x
	jmp .z_aim
.throw_rts
	rts

; Straight line to the chest at speed 16. component << 12 is speed*256.
!if (gr_vxh != gr_vxl + 4) | (gr_vyl != gr_vxl + 8) | (gr_vzl != gr_vxl + 16) | (gr_vzh != gr_vxl + 20) {
	!error "gr_v* layout"
}
.z_aim
	ldx obj_i
	lda cam_xh
	sec
	sbc gr_xh,x
	sta zc_sg
	lda cam_yh
	clc
	sbc gr_yh,x
	sta zc_sg+1
	lda cam_zh
	sec
	sbc gr_zh,x
	sta zc_sg+2
	ldy #2
.za_abs
	lda zc_sg,y
	jsr .z_abs
	sta zc_ad,y
	dey
	bpl .za_abs
	lda zc_ad
	clc
	adc zc_ad+1
	adc zc_ad+2
	sta zc_t
	lda zc_ad
	cmp zc_ad+1
	bcs +
	lda zc_ad+1
+
	cmp zc_ad+2
	bcs +
	lda zc_ad+2
+
	sta zc_mx
	lda zc_t
	sec
	sbc zc_mx
	lsr
	lsr
	sta zc_t
	lsr
	clc
	adc zc_t
	clc
	adc zc_mx
	bne +
	lda #1
+
	sta dlo
	ldy #0
.za_ax
	lda #0
	sta div_n0
	sta div_n1
	lda zc_ad,y
	lsr
	ror div_n1
	lsr
	ror div_n1
	lsr
	ror div_n1
	lsr
	ror div_n1
	sta div_n2
	jsr div24u8
	lda zc_sg,y
	bpl .za_pos
	sec
	lda #0
	sbc div_n0
	sta div_n0
	lda #0
	sbc div_n1
	sta div_n1
.za_pos
	tya
	asl
	asl
	asl
	clc
	adc obj_i
	tax
	lda div_n0
	sta gr_vxl,x
	lda div_n1
	sta gr_vxh,x
	iny
	cpy #3
	bne .za_ax
	rts

.z_abs
	bpl +
	eor #$ff
	clc
	adc #1
+
	rts

.fireball_live
	ldx #0
.fl
	lda gr_on,x
	beq .fl_n
	lda gr_flags,x
	and #RKT_F_FIREBALL
	beq .fl_n
	sec
	rts
.fl_n
	inx
	cpx #RKT_MAX
	bcc .fl
	clc
	rts

; After every opcode so the reloc walk stays aligned.
zc_sg	!byte 0, 0, 0
zc_ad	!byte 0, 0, 0
zc_t	!byte 0
zc_mx	!byte 0
