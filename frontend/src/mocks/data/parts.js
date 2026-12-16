import { PART_AVAILABILITY, PART_VISIBILITY } from '../../constants/categories';

function createPartSvg(category, label) {
  const palette = {
    Bearings: ['#0f2942', '#38bdf8'],
    Motors: ['#1e3a5f', '#f97316'],
    Sensors: ['#0f2942', '#22c55e'],
    Belts: ['#1e293b', '#eab308'],
    Valves: ['#0f2942', '#fb7185'],
    'Electrical Components': ['#172554', '#facc15'],
    Pumps: ['#0c4a6e', '#2dd4bf'],
    'Mechanical Components': ['#1e293b', '#94a3b8'],
    Other: ['#334155', '#cbd5e1'],
  };
  const [bg, accent] = palette[category] || palette.Other;
  const safeText = String(label || category).slice(0, 18);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280" viewBox="0 0 400 280"><rect width="400" height="280" fill="${bg}"/><circle cx="200" cy="122" r="54" fill="none" stroke="${accent}" stroke-width="8" stroke-dasharray="14 8"/><circle cx="200" cy="122" r="24" fill="${accent}" opacity="0.25"/><text x="200" y="225" text-anchor="middle" fill="#f8fafc" font-family="Arial, sans-serif" font-size="18" font-weight="bold">${safeText}</text><text x="200" y="248" text-anchor="middle" fill="#94a3b8" font-family="Arial, sans-serif" font-size="13">${category}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const RAW_PARTS = [
  // Bearings (8)
  ['Deep Groove Ball Bearing 6205-2RS', 'SKF-6205-2RS', 'Bearings', 'SKF', '6205-2RS', 'ID 25mm, OD 52mm, Width 15mm, Rubber Sealed', 28, 680, 'org-2', 'PUBLIC'],
  ['Tapered Roller Bearing 30208', 'FAG-30208-A', 'Bearings', 'FAG', '30208-A', 'ID 40mm, OD 80mm, Width 19.75mm, High radial load', 14, 1450, 'org-2', 'PUBLIC'],
  ['Spherical Roller Bearing 22212 E', 'SKF-22212-E', 'Bearings', 'SKF', '22212 E', 'ID 60mm, OD 110mm, Width 28mm, Self-aligning', 6, 4200, 'org-1', 'PUBLIC'],
  ['Angular Contact Spindle Bearing 7008C', 'NSK-7008CTYN', 'Bearings', 'NSK', '7008CTYNSULP4', 'ID 40mm, OD 68mm, P4 precision for CNC spindles', 4, 6800, 'org-7', 'NETWORK_ONLY'],
  ['Pillow Block Bearing Unit UCP 208', 'NTN-UCP208', 'Bearings', 'NTN', 'UCP208D1', 'Shaft 40mm, Cast iron housing, Set screw lock', 19, 1850, 'org-2', 'PUBLIC'],
  ['Needle Roller Bearing NK 30/20', 'INA-NK30-20', 'Bearings', 'INA', 'NK30/20', 'ID 30mm, OD 40mm, Width 20mm, Heavy series', 2, 920, 'org-5', 'NETWORK_ONLY'],
  ['Thrust Ball Bearing 51110', 'NBC-51110', 'Bearings', 'NBC', '51110', 'ID 50mm, OD 70mm, Height 14mm, Single direction', 12, 540, 'org-1', 'PRIVATE'],
  ['Flanged Bearing Unit UCF 206', 'SKF-UCF206', 'Bearings', 'SKF', 'FY 30 TF', 'Shaft 30mm, 4-bolt square flange', 0, 1650, 'org-6', 'PUBLIC'],

  // Motors (7)
  ['3-Phase Induction Motor 5 HP', 'ABB-M2BAX-5HP', 'Motors', 'ABB', 'M2BAX 112M4', '5 HP / 3.7 kW, 415V, 1440 RPM, IE2, B3 Foot', 3, 24500, 'org-2', 'PUBLIC'],
  ['AC Servo Motor 1.5 kW', 'MIT-HG-SR152', 'Motors', 'Mitsubishi', 'HG-SR152', '1.5 kW, 2000 RPM, 7.16 Nm, 22-bit encoder', 2, 46000, 'org-6', 'PUBLIC'],
  ['Flameproof Motor 10 HP', 'CG-FLP-10HP', 'Motors', 'Crompton Greaves', 'E132M-4', '10 HP, 415V, Ex-d IIC T4, IP55', 1, 52000, 'org-3', 'NETWORK_ONLY'],
  ['3-Phase Brake Motor 2 HP', 'SIE-1LE1-2HP', 'Motors', 'Siemens', '1LE1001-0DB3', '2 HP / 1.5 kW, 1420 RPM, 24V DC Fail-safe brake', 4, 19800, 'org-6', 'PUBLIC'],
  ['Geared Induction Motor 0.75 kW', 'BON-BN80B4', 'Motors', 'Bonfiglioli', 'VF62/BN80B4', '0.75 kW, Ratio 20:1, Output 70 RPM', 2, 21500, 'org-1', 'PUBLIC'],
  ['DC Shunt Motor 3 HP', 'ABB-DMI-3HP', 'Motors', 'ABB', 'DMI 90S', '3 HP, 220V Armature, 1500 RPM, Reconditioned', 1, 18500, 'org-3', 'PUBLIC'],
  ['High-Speed CNC Spindle Motor 7.5 kW', 'FAN-A06B-75', 'Motors', 'Fanuc', 'BiI 112L', '7.5 kW, 12000 RPM, Air-cooled, Internal spare', 1, 88000, 'org-1', 'PRIVATE'],

  // Sensors (7)
  ['Inductive Proximity Sensor M12', 'OMR-E2E-X3D1', 'Sensors', 'Omron', 'E2E-X3D1-N', 'M12, 3mm range, DC 2-wire NO, IP67', 32, 1450, 'org-6', 'PUBLIC'],
  ['Photoelectric Diffuse Sensor', 'SICK-WTB4-3P', 'Sensors', 'SICK', 'WTB4-3P2161', '150mm range, PNP, Background suppression', 11, 4800, 'org-6', 'PUBLIC'],
  ['Pressure Transmitter 0-250 Bar', 'DAN-MBS3000', 'Sensors', 'Danfoss', 'MBS 3000-3411', '4-20mA output, G1/4A process connection', 5, 6200, 'org-4', 'PUBLIC'],
  ['PT100 RTD Temperature Sensor', 'WIKA-TR10-B', 'Sensors', 'WIKA', 'TR10-B', 'Class A, -50 to 400C, 6mm SS316 sheath', 14, 2100, 'org-1', 'NETWORK_ONLY'],
  ['Rotary Incremental Encoder 1024 PPR', 'AUT-E50S8', 'Sensors', 'Autonics', 'E50S8-1024-3-T-24', '50mm dia, 8mm shaft, Totem pole output', 6, 3900, 'org-7', 'PUBLIC'],
  ['Capacitive Level Sensor M30', 'IFM-KI5082', 'Sensors', 'ifm electronic', 'KI5082', 'M30, 15mm flush, 10-36V DC, PNP', 3, 5400, 'org-5', 'NETWORK_ONLY'],
  ['Ultrasonic Distance Sensor', 'PEP-UC2000', 'Sensors', 'Pepperl+Fuchs', 'UC2000-30GM', '200-2000mm range, 0-10V analog', 0, 8900, 'org-6', 'PUBLIC'],

  // Belts (7)
  ['Classical V-Belt B-52', 'FEN-B52', 'Belts', 'Fenner', 'B-52', 'Top width 17mm, Inside length 1320mm', 45, 420, 'org-2', 'PUBLIC'],
  ['Wedge V-Belt SPZ-1400', 'OPT-SPZ1400', 'Belts', 'Optibelt', 'SPZ 1400', 'Width 9.7mm, Pitch length 1400mm', 26, 380, 'org-2', 'PUBLIC'],
  ['HTD Timing Belt 8M-1200-30', 'GAT-1200-8M', 'Belts', 'Gates', 'PowerGrip HTD 8M', 'Pitch 8mm, Length 1200mm, Width 30mm', 9, 2450, 'org-1', 'PUBLIC'],
  ['Poly-V Ribbed Belt 6PJ-864', 'CON-6PJ864', 'Belts', 'ContiTech', '6PJ 864', '6 ribs, Effective length 864mm', 15, 790, 'org-3', 'PUBLIC'],
  ['Cogged Raw Edge V-Belt XPB-1800', 'FEN-XPB1800', 'Belts', 'Fenner', 'XPB 1800', 'High torque, Heat & oil resistant', 7, 1120, 'org-5', 'NETWORK_ONLY'],
  ['Conveyor Flat Belt PU 2-Ply', 'HAB-FAB-250', 'Belts', 'Habasit', 'FAB-8E', 'Width 250mm, 3m endless loop, Food grade', 2, 5600, 'org-1', 'PRIVATE'],
  ['Variable Speed Belt 28x8x900', 'OPT-VS-900', 'Belts', 'Optibelt', 'Vario Power', 'Top width 28mm, Angle 26 deg', 4, 1850, 'org-7', 'PUBLIC'],

  // Valves (7)
  ['Pneumatic Solenoid Valve 5/2-Way', 'FES-VUVG-L14', 'Valves', 'Festo', 'VUVG-L14-M52', '24V DC, G1/8 port, Monostable', 14, 3850, 'org-4', 'PUBLIC'],
  ['Hydraulic Directional Control Valve', 'REX-4WE6D6X', 'Valves', 'Bosch Rexroth', '4WE 6 D6X/EG24N9K4', 'CETOP 3, 24V DC, Max 350 Bar', 3, 12400, 'org-4', 'PUBLIC'],
  ['SS316 Ball Valve 1 Inch Flanged', 'AUD-BV-100', 'Valves', 'Audco', 'Class 150', '1 inch NB, Full bore, PTFE seat', 10, 3200, 'org-4', 'PUBLIC'],
  ['Proportional Pressure Relief Valve', 'YUK-EBG-03', 'Valves', 'Yuken', 'EBG-03-C-50', '3/8 inch, Max 210 Bar, 24V DC coil', 2, 18900, 'org-5', 'NETWORK_ONLY'],
  ['Pilot Operated Check Valve', 'SMC-AKH08', 'Valves', 'SMC', 'AKH08-00', '8mm push-in, Cracking pressure 0.05 MPa', 22, 950, 'org-1', 'PUBLIC'],
  ['Steam Globe Control Valve 2 Inch', 'FOR-GC-50', 'Valves', 'Forbes Marshall', 'PN40-50', '2 inch, Pneumatic actuator, SS trim', 1, 29500, 'org-1', 'PRIVATE'],
  ['Manual Lever Valve 4/3 Closed Center', 'JAN-MV43', 'Valves', 'Janatics', 'DS245SR61', '1/4 BSP, Spring return to center', 8, 2400, 'org-4', 'PUBLIC'],

  // Electrical Components (8)
  ['3-Pole Power Contactor 32A', 'SCH-LC1D32M7', 'Electrical Components', 'Schneider Electric', 'LC1D32M7', '32A AC-3, 220V AC coil, 1NO+1NC', 18, 2650, 'org-6', 'PUBLIC'],
  ['Variable Frequency Drive 3.7 kW', 'ABB-ACS355-37', 'Electrical Components', 'ABB', 'ACS355-03E-08A8-4', '3-phase 380-480V, 8.8A, Modbus RTU', 2, 26800, 'org-6', 'PUBLIC'],
  ['SMPS Power Supply 24V DC 10A', 'MEA-SDR-240', 'Electrical Components', 'Mean Well', 'SDR-240-24', '240W, DIN rail, 100-240V AC input', 12, 3450, 'org-3', 'PUBLIC'],
  ['MCCB 100A 3-Pole 36kA', 'LT-DN1-100', 'Electrical Components', 'L&T', 'DN1-100C', '100A rated, Thermal magnetic release', 7, 5100, 'org-2', 'PUBLIC'],
  ['PLC Digital Input Module 16-Ch', 'SIE-6ES7-321', 'Electrical Components', 'Siemens', '6ES7321-1BH02-0AA0', 'S7-300, 16x 24V DC sink/source', 2, 16500, 'org-1', 'NETWORK_ONLY'],
  ['Thermal Overload Relay 12-18A', 'SCH-LRD21', 'Electrical Components', 'Schneider Electric', 'LRD21', 'Class 10A, Manual/Auto reset', 15, 1380, 'org-6', 'PUBLIC'],
  ['Emergency Stop Push Button Box', 'EAT-M22-PV', 'Electrical Components', 'Eaton', 'M22-PV/KC11/IY', '40mm mushroom twist-release, 1NO+1NC', 20, 890, 'org-3', 'PUBLIC'],
  ['Servo Drive Amplifier 2 kW', 'DEL-ASD-B2', 'Electrical Components', 'Delta', 'ASD-B2-2023-B', '220V 3-phase, Pulse/Analog control', 1, 22400, 'org-7', 'PRIVATE'],

  // Pumps (7)
  ['Centrifugal Coolant Pump 0.5 HP', 'GRU-MTR3-5', 'Pumps', 'Grundfos', 'MTR 3-5/5', 'Immersion depth 180mm, 3-phase 415V', 4, 14800, 'org-7', 'PUBLIC'],
  ['Hydraulic Gear Pump 16 cc/rev', 'DOW-1PF2G', 'Pumps', 'Dowty', '1PF2G-16', 'Clockwise, Max 250 Bar, SAE A flange', 3, 11200, 'org-4', 'PUBLIC'],
  ['Multistage Booster Pump 3 HP', 'CRI-MV-3HP', 'Pumps', 'CRI Pumps', 'MV 4/10', 'SS304 impellers, Head 65m, 415V', 2, 23500, 'org-2', 'PUBLIC'],
  ['Diaphragm Metering Pump 20 LPH', 'MIL-P056', 'Pumps', 'Milton Roy', 'P056-398TI', '20 LPH at 7 Bar, PVDF head', 2, 17900, 'org-5', 'NETWORK_ONLY'],
  ['Variable Displacement Vane Pump', 'YUK-PV2R1-25', 'Pumps', 'Yuken', 'PV2R1-25-F', '25 cc/rev, Low noise, Foot mount', 1, 19400, 'org-4', 'PUBLIC'],
  ['Submersible Dewatering Pump 2 HP', 'KSB-AMA-2HP', 'Pumps', 'KSB', 'Ama-Drainer N302', 'Single phase, Float switch, Cast iron', 0, 16200, 'org-3', 'PUBLIC'],
  ['High-Pressure Coolant Pump 20 Bar', 'BRI-HPA-20', 'Pumps', 'Brinkmann', 'SAL403/320', 'For deep-hole CNC drilling, Internal backup', 1, 41000, 'org-1', 'PRIVATE'],

  // Mechanical Components (7)
  ['Jaw Flexible Coupling L-110', 'LOV-L110', 'Mechanical Components', 'Lovejoy', 'L-110', 'Bore 28mm, Buna-N spider, Cast iron', 16, 1350, 'org-2', 'PUBLIC'],
  ['Linear Guideway Block HGH25CA', 'HIW-HGH25CA', 'Mechanical Components', 'HIWIN', 'HGH25CAZ0H', '25mm rail width, Heavy load flange', 8, 3600, 'org-7', 'PUBLIC'],
  ['Ball Screw Nut SFU 2005', 'TBI-SFU2005', 'Mechanical Components', 'TBI Motion', 'SFU2005-4', '20mm dia, 5mm pitch, Zero backlash', 5, 2900, 'org-7', 'PUBLIC'],
  ['Taper Lock Bush 2012 (35mm)', 'FEN-TL2012-35', 'Mechanical Components', 'Fenner', '2012-35', 'Bore 35mm, Keyway 10x8mm', 24, 520, 'org-2', 'PUBLIC'],
  ['Oil Seal TC 45x65x10 Viton', 'NOK-TC45-65', 'Mechanical Components', 'NOK', 'TC 45 65 10 FKM', 'Double lip with garter spring, High temp', 35, 340, 'org-4', 'PUBLIC'],
  ['Roller Chain 12B-1 Simplex (5m)', 'ROL-12B1-5M', 'Mechanical Components', 'Rolon', '12B-1', '3/4 inch pitch, Pre-lubricated, 5m box', 6, 3100, 'org-5', 'NETWORK_ONLY'],
  ['Pneumatic Cylinder ISO 63x150', 'JAN-ISO63-150', 'Mechanical Components', 'Janatics', 'A24063150O', '63mm bore, 150mm stroke, Magnetic piston', 4, 4700, 'org-1', 'PUBLIC'],

  // Other (6)
  ['Hydraulic Filter Element 10 Micron', 'HYD-0160D010', 'Other', 'HYDAC', '0160 D 010 BN4HC', 'Fiberglass media, Collapse 20 Bar', 12, 2800, 'org-4', 'PUBLIC'],
  ['Compressed Air FRL Unit 1/2 BSP', 'SMC-AC40-04', 'Other', 'SMC', 'AC40-04G-A', 'Filter + Regulator + Lubricator, Auto drain', 7, 5200, 'org-1', 'PUBLIC'],
  ['Silicone Hose Elbow 50mm 90-Deg', 'SAM-ELB50', 'Other', 'Samco', 'E90-50', '4-ply polyester reinforced, -40 to 180C', 10, 1150, 'org-3', 'PUBLIC'],
  ['Industrial Grease Cartridge EP2', 'SKF-LGMT2-400', 'Other', 'SKF', 'LGMT 2/0.4', '400g cartridge, Lithium soap, NLGI 2', 30, 480, 'org-2', 'PUBLIC'],
  ['CNC Coolant Nozzle Flex Kit', 'LOC-14-KIT', 'Other', 'Loc-Line', '41401', '1/4 inch modular acetal hose, 12-pc set', 14, 650, 'org-7', 'PUBLIC'],
  ['Laser Shaft Alignment Shim Pack', 'PRU-SHIM-SS', 'Other', 'Pruftechnik', 'SS-304-KIT', '0.05mm to 2.0mm slotted SS shims, 100 pcs', 3, 4900, 'org-5', 'NETWORK_ONLY'],
];

function computeAvailability(qty) {
  if (qty <= 0) return PART_AVAILABILITY.OUT_OF_STOCK;
  if (qty <= 4) return PART_AVAILABILITY.LOW_STOCK;
  return PART_AVAILABILITY.AVAILABLE;
}

export const SEED_PARTS = RAW_PARTS.map((item, idx) => {
  const [name, partNumber, category, brand, model, specifications, quantity, price, organizationId, visibility] = item;
  const daysAgo = (idx % 18) + 1;
  const updatedAt = new Date(Date.UTC(2026, 11, 15 - (idx % 12), 10 + (idx % 8), 15, 0)).toISOString();
  const createdAt = new Date(Date.UTC(2026, 10, 1 + daysAgo, 9, 0, 0)).toISOString();

  return {
    id: `part-${idx + 1}`,
    name,
    partNumber,
    category,
    brand,
    model,
    specifications,
    quantity,
    price,
    availability: computeAvailability(quantity),
    visibility: visibility || PART_VISIBILITY.PUBLIC,
    description: `${name} (${brand} ${model}). ${specifications}. Ready for immediate dispatch or local pickup from industrial store.`,
    imageUrl: createPartSvg(category, partNumber),
    organizationId,
    createdAt,
    updatedAt,
  };
});
