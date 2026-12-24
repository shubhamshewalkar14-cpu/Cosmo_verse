export interface MissionMilestone {
  date: string;
  title: string;
  detail: string;
}

export interface SpaceMission {
  id: string;
  name: string;
  agency: string;
  country: string;
  launchDate: string;
  status: string;
  statusSourceDate: string;
  category: 'lunar' | 'planetary' | 'solar' | 'observatory' | 'interstellar' | 'human-spaceflight';
  spacecraft: string;
  destination: string;
  summary: string;
  objectives: string[];
  achievements: string[];
  discoveries: string[];
  milestones: MissionMilestone[];
  trajectoryType: 'earth-orbit' | 'lunar-transfer' | 'lagrange-l2' | 'lagrange-l1' | 'mars-transfer' | 'solar-close' | 'grand-tour';
  color: string;
  source: string;
  isIsro?: boolean;
}
