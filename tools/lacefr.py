import math, random
W, H = 240, 84
C = '#48161d'
IV = '#e3e0da'
def edge(x):  # 큰 물결 + 잔물결
    return 54 + 9*math.cos(2*math.pi*x/120) + 1.6*math.cos(2*math.pi*x/20)
def band_path():
    pts = ' '.join(f'L{x:.1f},{edge(x):.1f}' for x in [i*1.0 for i in range(-2, W+3)])
    return f'M-2,-2 L-2,{edge(-2):.1f} {pts} L{W+2},-2 Z'
def rose(cx, cy, r):
    s = []
    for k in range(6):
        a = k*math.pi/3 + 0.3
        px, py = cx + r*0.62*math.cos(a), cy + r*0.62*math.sin(a)
        s.append(f'<ellipse cx="{px:.1f}" cy="{py:.1f}" rx="{r*0.52:.1f}" ry="{r*0.38:.1f}" transform="rotate({math.degrees(a):.0f} {px:.1f} {py:.1f})" fill="{C}" stroke="{IV}" stroke-width=".7"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{r*0.55:.1f}" fill="{C}" stroke="{IV}" stroke-width=".8"/>')
    sp = []
    for t in range(0, 220):
        th = t/220*4.2*math.pi; rr = r*0.48*(1-t/240)
        sp.append(f'{cx+rr*math.cos(th):.1f},{cy+rr*math.sin(th):.1f}')
    s.append(f'<polyline points="{" ".join(sp)}" fill="none" stroke="{IV}" stroke-width=".6" opacity=".9"/>')
    return ''.join(s)
def leaf(x, y, ang, L):
    a = math.radians(ang); dx, dy = math.cos(a), math.sin(a); nx, ny = -dy, dx
    tx, ty = x+dx*L, y+dy*L; w = L*0.32
    d = f'M{x:.1f},{y:.1f} Q{x+dx*L/2+nx*w:.1f},{y+dy*L/2+ny*w:.1f} {tx:.1f},{ty:.1f} Q{x+dx*L/2-nx*w:.1f},{y+dy*L/2-ny*w:.1f} {x:.1f},{y:.1f}Z'
    return (f'<path d="{d}" fill="{C}" stroke="{IV}" stroke-width=".6"/>'
            f'<path d="M{x:.1f},{y:.1f} L{tx-dx*2:.1f},{ty-dy*2:.1f}" stroke="{IV}" stroke-width=".55"/>')
def vine(x0):
    return (f'<path d="M{x0-10},{30} C{x0+10},{10} {x0+30},{44} {x0+52},{26} S{x0+86},{14} {x0+110},{30}" fill="none" stroke="{C}" stroke-width="3.2" stroke-linecap="round"/>'
            f'<path d="M{x0-10},{30} C{x0+10},{10} {x0+30},{44} {x0+52},{26} S{x0+86},{14} {x0+110},{30}" fill="none" stroke="{IV}" stroke-width=".6"/>')
def motif(ox):
    s = [vine(ox)]
    s.append(rose(ox+30, 24, 13))
    s.append(rose(ox+92, 40, 9))
    s += [leaf(ox+46, 30, 20, 16), leaf(ox+52, 22, -40, 14), leaf(ox+10, 34, 160, 14), leaf(ox+70, 46, 60, 13), leaf(ox+108, 22, -60, 12), leaf(ox+80, 18, 200, 12)]
    s += [leaf(ox+20, 46, 100, 11), leaf(ox+100, 8, -10, 11), leaf(ox+38, 8, 150, 10), leaf(ox+118, 36, 120, 10)]
    for (x, y) in [(ox+62, 10), (ox+112, 48), (ox+4, 12)]:
        s.append(f'<circle cx="{x}" cy="{y}" r="3.2" fill="{C}" stroke="{IV}" stroke-width=".6"/><circle cx="{x}" cy="{y}" r="1" fill="{IV}"/>')
    return ''.join(s)
def lashes():
    random.seed(7); s = []
    n = 80
    for i in range(n):
        x = (i+0.5)*W/n
        L = 6 + (i*37 % 7) + (3 if i % 4 == 0 else 0)
        e = edge(x)
        sl = (edge(x+0.5)-edge(x-0.5))
        ang = math.atan2(1, -sl*0.6)
        s.append(f'M{x:.1f},{e-1:.1f} l{math.cos(ang)*0+sl*0.3:.1f},{L:.1f}')
    return f'<path d="{" ".join(s)}" stroke="{C}" stroke-width=".85" stroke-linecap="round" fill="none"/>'
def cord():
    pts = ' '.join(f'{x:.1f},{edge(x)-1.2:.1f}' for x in range(-2, W+3))
    return f'<polyline points="{pts}" fill="none" stroke="{C}" stroke-width="2.4" stroke-linejoin="round"/>'
def content():
    return f'''<defs>
<pattern id="net" width="5" height="4.33" patternUnits="userSpaceOnUse"><path d="M0,2.17 L1.25,0 L3.75,0 L5,2.17 L3.75,4.33 L1.25,4.33 Z" fill="none" stroke="{C}" stroke-width=".62"/></pattern>
<clipPath id="band"><path d="{band_path()}"/></clipPath></defs>
<g clip-path="url(#band)"><rect x="-2" y="-2" width="{W+4}" height="{H}" fill="{C}" opacity=".22"/><rect x="-2" y="-2" width="{W+4}" height="{H}" fill="url(#net)"/>
<rect x="-2" y="-2" width="{W+4}" height="7" fill="{C}"/>
{motif(-120)}{motif(0)}{motif(120)}{motif(240)}</g>{cord()}{lashes()}'''
open('/home/claude/wedding/assets/img/lace-h.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{content()}</svg>')
open('/home/claude/wedding/assets/img/lace-v.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{H}" height="{W}" viewBox="0 0 {H} {W}"><g transform="matrix(0 1 1 0 0 0)">{content()}</g></svg>')
print('ok')
