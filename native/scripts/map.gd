extends Control
var arena
func _draw():
	var frame=Rect2(Vector2.ZERO,size)
	draw_rect(frame,Color("#101a17"))
	var bounds=Rect2(-arena.SIZE/2,arena.SIZE)
	if arena.mode_kind in ["escort","siege","defense"] or arena.final_mode:bounds=Rect2(Vector2(-620,-420),Vector2(1240,840))
	if arena.dungeon():
		var min_v=Vector2.ZERO
		var max_v=Vector2.ZERO
		for tile in arena.floor_cells:
			min_v=min_v.min(Vector2(tile)*arena.TILE)
			max_v=max_v.max(Vector2(tile)*arena.TILE)
		bounds=Rect2(min_v-Vector2.ONE*arena.TILE,max_v-min_v+Vector2.ONE*arena.TILE*2)
	var scale=minf((size.x-36)/bounds.size.x,(size.y-36)/bounds.size.y)
	var offset=size/2-bounds.get_center()*scale
	if arena.dungeon():
		for tile in arena.floor_cells:
			draw_rect(Rect2(Vector2(tile)*arena.TILE*scale+offset-Vector2.ONE*arena.TILE*scale/2,Vector2.ONE*arena.TILE*scale),Color("#455650"))
		for room in arena.rooms:
			if room.type=="entry" or arena.found_rooms.has(room.id):
				draw_circle(room.pos*scale+offset,6,Color("#c98665") if room.type=="boss" else Color("#d6b67b") if room.type=="seal" else Color("#809a88"))
	else:
		draw_rect(Rect2(bounds.position*scale+offset,bounds.size*scale),Color("#35453b"))
	for s in arena.sites:
		if not s.used:
			draw_circle(s.pos*scale+offset,4,Color("#87bfa0"))
	if arena.mode_kind=="escort":
		draw_line(Vector2(-410,0)*scale+offset,Vector2(410,0)*scale+offset,Color("#d6b77b"),4)
		draw_circle(arena.cart*scale+offset,7,Color("#e4bf83"))
		draw_circle(Vector2(410,0)*scale+offset,5,Color("#9cdbad"))
	for e in arena.enemies:
		if e.boss and not e.dead:
			draw_circle(e.pos*scale+offset,6,Color("#de786a"))
	draw_circle(arena.p.pos*scale+offset,6,Color("#f4d18d"))
