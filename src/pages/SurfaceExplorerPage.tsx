import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ArrowUpRight } from 'lucide-react';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { Starfield } from '@/components/three/Starfield';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataBadge } from '@/components/shared/DataBadge';

function TerrainPlane({ world }: { world: 'mars' | 'moon' }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(80, 80, 96, 96);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const ridge = Math.sin(x * 0.12) * Math.cos(y * 0.11) * 1.4;
      const bump = Math.sin(x * 0.35 + y * 0.25) * 0.45;
      const crater = -Math.exp(-((x - 6) ** 2 + (y + 4) ** 2) / 36) * 2.1;
      const crater2 = -Math.exp(-((x + 11) ** 2 + (y - 8) ** 2) / 22) * 1.3;
      pos.setZ(i, ridge + bump + crater + crater2);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]}>
      <meshStandardMaterial
        color={world === 'mars' ? '#a65434' : '#949aa4'}
        roughness={0.96}
        metalness={0.04}
      />
    </mesh>
  );
}

export default function SurfaceExplorerPage() {
  const [world, setWorld] = useState<'mars' | 'moon'>('mars');
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <PageHeader
        title="Planet Surface Explorer"
        subtitle="Educational 3D terrain vistas for Mars and Earth’s Moon. Drag to look around the horizon and explore surface conditions."
        provenance="SIMULATED"
        source="Illustrative procedural cratered terrain (not actual DEM elevation tiles)"
        actions={
          <Button size="sm" variant="outline" onClick={() => navigate('/solar-system')}>
            Return to Orbit <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={world === 'mars' ? 'default' : 'secondary'} onClick={() => setWorld('mars')}>
          Mars – Jezero Region (Illustrative)
        </Button>
        <Button size="sm" variant={world === 'moon' ? 'default' : 'secondary'} onClick={() => setWorld('moon')}>
          Moon – South Polar Basin (Illustrative)
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="relative h-[440px] w-full bg-[#02040a]">
          <SpaceCanvas cameraPosition={[0, 3.6, 12]} fov={52} enableBloom={false}>
            <color attach="background" args={[world === 'mars' ? '#2c1711' : '#020408']} />
            <fog attach="fog" args={[world === 'mars' ? '#3a1f16' : '#04060c', 18, 65]} />
            <ambientLight intensity={world === 'mars' ? 0.45 : 0.25} color={world === 'mars' ? '#ffb899' : '#c8d6f0'} />
            <directionalLight position={[18, 12, -16]} intensity={world === 'mars' ? 2.2 : 2.6} color="#fff5e6" />
            <Starfield radius={90} countMultiplier={world === 'moon' ? 0.9 : 0.3} drift={false} showMilkyWayBackdrop={world === 'moon'} />
            <TerrainPlane world={world} />
            <OrbitControls enableDamping maxPolarAngle={Math.PI * 0.48} minDistance={4} maxDistance={24} />
          </SpaceCanvas>
          <div className="pointer-events-none absolute top-3 left-3">
            <DataBadge provenance="SIMULATED" />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 font-mono text-xs">
        <Card>
          <CardContent className="p-3">
            <div className="text-[10px] text-slate-500 uppercase">Surface Gravity</div>
            <div className="text-base text-sky-300 font-semibold mt-0.5">{world === 'mars' ? '3.72 m/s² (0.38 g)' : '1.62 m/s² (0.165 g)'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-[10px] text-slate-500 uppercase">Surface Atmosphere</div>
            <div className="text-base text-amber-200 font-semibold mt-0.5">{world === 'mars' ? '~0.6% Earth (CO₂)' : 'Near-vacuum exosphere'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-[10px] text-slate-500 uppercase">Temperature Range</div>
            <div className="text-base text-slate-100 font-semibold mt-0.5">{world === 'mars' ? '−140 °C to +20 °C' : '−246 °C to +120 °C'}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
