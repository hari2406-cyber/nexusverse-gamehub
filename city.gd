extends Node3D

var rider: CharacterBody3D
var camera: Camera3D
var hud: Label
var marker: MeshInstance3D
var stops := [Vector3(0, 1.2, -42), Vector3(42, 1.2, 0), Vector3(0, 1.2, 42), Vector3(-42, 1.2, 0)]
var stop_index := 0
var carrying := false
var coins := 0
var speed := 0.0
var bike: Node3D
var steering := 0.0

func box(parent: Node3D, pos: Vector3, size: Vector3, color: Color, solid := false) -> MeshInstance3D:
	var mesh := MeshInstance3D.new()
	var shape := BoxMesh.new()
	shape.size = size
	mesh.mesh = shape
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.76
	mesh.material_override = mat
	parent.add_child(mesh)
	mesh.position = pos
	if solid:
		var body := StaticBody3D.new()
		parent.add_child(body)
		body.position = pos
		var collision := CollisionShape3D.new()
		var collision_box := BoxShape3D.new()
		collision_box.size = size
		collision.shape = collision_box
		body.add_child(collision)
	return mesh

func _ready() -> void:
	var world := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("#8ebbd5")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#d6e4fa")
	env.ambient_light_energy = 0.7
	world.environment = env
	add_child(world)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -32, 0)
	sun.shadow_enabled = true
	add_child(sun)
	box(self, Vector3(0,-0.25,0), Vector3(130,0.5,130), Color("#45474c"), true)
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026
	var paints := [Color("#d5a978"), Color("#a7c6c4"), Color("#e0b5a0"), Color("#b1b8d4")]
	for x in [-48,-32,-16,16,32,48]:
		for z in [-48,-32,-16,16,32,48]:
			var h := rng.randf_range(5, 15)
			box(self, Vector3(x,h/2,z), Vector3(10,h,10), paints[rng.randi_range(0,3)], true)
			box(self, Vector3(x,h+0.18,z), Vector3(10.5,0.36,10.5), Color("#645557"))
			for floor_num in range(1, int(h/2)):
				box(self, Vector3(x, floor_num*2.0, z+5.02), Vector3(7,0.75,0.06), Color("#354e60"))
			box(self, Vector3(x,1.1,z+5.1), Vector3(7,0.7,0.14), Color("#a44b36"))
	for n in range(-58, 59, 6):
		box(self, Vector3(0,0.012,n), Vector3(0.12,0.02,2.8), Color("#e7cf8a"))
		box(self, Vector3(n,0.015,0), Vector3(2.8,0.02,0.12), Color("#e7cf8a"))
	rider = CharacterBody3D.new()
	add_child(rider)
	rider.position = Vector3(0,1,12)
	var collider := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.42
	capsule.height = 1.5
	collider.shape = capsule
	rider.add_child(collider)
	bike = Node3D.new()
	rider.add_child(bike)
	box(bike, Vector3(0,0,0), Vector3(0.48,0.38,1.55), Color("#edaa25"))
	box(bike, Vector3(0,0.3,0.18), Vector3(0.4,0.18,0.8), Color("#20242b"))
	box(bike, Vector3(0,0.68,0.15), Vector3(0.47,0.65,0.34), Color("#347b8e"))
	box(bike, Vector3(0,1.1,0.12), Vector3(0.38,0.38,0.38), Color("#f5c14b"))
	box(bike, Vector3(0,0.38,-0.65), Vector3(0.8,0.08,0.08), Color("#22252a"))
	for z in [-0.62, 0.62]:
		var wheel := MeshInstance3D.new()
		var cylinder := CylinderMesh.new()
		cylinder.top_radius = 0.32
		cylinder.bottom_radius = 0.32
		cylinder.height = 0.18
		wheel.mesh = cylinder
		var rubber := StandardMaterial3D.new()
		rubber.albedo_color = Color("#17191e")
		wheel.material_override = rubber
		bike.add_child(wheel)
		wheel.position = Vector3(0,-0.34,z)
		wheel.rotation.z = PI/2
	camera = Camera3D.new()
	add_child(camera)
	camera.current = true
	marker = MeshInstance3D.new()
	var ring := TorusMesh.new()
	ring.inner_radius = 0.8
	ring.outer_radius = 1.15
	marker.mesh = ring
	var glow := StandardMaterial3D.new()
	glow.albedo_color = Color("#ffb32f")
	glow.emission_enabled = true
	glow.emission = Color("#ff8a12")
	glow.emission_energy_multiplier = 1.4
	marker.material_override = glow
	add_child(marker)
	marker.position = stops[stop_index]
	var layer := CanvasLayer.new()
	add_child(layer)
	hud = Label.new()
	layer.add_child(hud)
	hud.position = Vector2(18,18)
	hud.add_theme_font_size_override("font_size", 20)
	hud.add_theme_constant_override("outline_size", 5)
	update_hud()

func update_hud() -> void:
	var objective := "Pick up passenger" if not carrying else "Drop off passenger"
	hud.text = "SPEED TO THE CITY | Chennai\n%d km/h   Coins: %d\n%s: %dm\nW/S accelerate/brake | A/D steer | E interact" % [int(abs(speed)*3.6), coins, objective, int(rider.position.distance_to(stops[stop_index]))]

func _physics_process(delta: float) -> void:
	if not rider:
		return
	var throttle := (1.0 if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP) else 0.0) - (1.0 if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN) else 0.0)
	var turn := (1.0 if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT) else 0.0)
	speed = move_toward(speed, throttle * 17.0, (8.0 if throttle != 0 else 4.0) * delta)
	rider.rotate_y(turn * clamp(abs(speed)/7.0,0.0,1.0) * 1.8 * delta * (1 if speed >= 0 else -1))
	steering = lerp(steering, -turn * 0.22, min(1.0,delta*7))
	bike.rotation.z = steering
	var forward := -rider.basis.z
	rider.velocity.x = forward.x * speed
	rider.velocity.z = forward.z * speed
	rider.velocity.y -= 20.0 * delta
	rider.move_and_slide()
	if rider.get_slide_collision_count() > 0 and abs(speed) > 5:
		speed *= 0.9
	var desired := rider.global_position + rider.basis * Vector3(0,3.1,6.5)
	camera.global_position = camera.global_position.lerp(desired, min(1.0,delta*6))
	camera.look_at(rider.global_position + Vector3(0,0.6,0))
	marker.rotation.y += delta
	update_hud()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_E and rider:
		if rider.position.distance_to(stops[stop_index]) < 5 and abs(speed) < 3:
			if carrying:
				coins += 100
			carrying = not carrying
			stop_index = (stop_index + 1) % stops.size()
			marker.position = stops[stop_index]
			update_hud()
