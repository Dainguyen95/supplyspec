import { CrossReference, ElectronicPart } from "@/types/part";

export interface RiskBreakdown {
  lifecycleRisk: number;
  supplyChainRisk: number;
  complianceRisk: number;
}

export interface ParametricSpecs {
  package: string;
  voltageRange: string;
  operatingTemp: string;
  mountingType: string;
  msl: string;
  pinCount: string;
  extraSpecs: { label: string; value: string }[];
}

export interface CrossRefComparison {
  equivalencePercent: number;
  package: string;
  voltageRange: string;
  operatingTemp: string;
  diffLabel: string;
  isExactDropIn: boolean;
}

export interface PartExtendedData {
  riskBreakdown: RiskBreakdown;
  parametricSpecs: ParametricSpecs;
  crossRefComparisons: Record<string, CrossRefComparison>;
}

const SPECIFIC_SPECS: Record<string, Partial<ParametricSpecs>> = {
  STM32F407VGT6: {
    package: "LQFP-100 (14x14 mm)",
    voltageRange: "1.8V – 3.6V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 3 (168 hrs)",
    pinCount: "100",
    extraSpecs: [
      { label: "Lõi vi xử lý", value: "ARM Cortex-M4F (168 MHz)" },
      { label: "Bộ nhớ Flash / SRAM", value: "1 MB Flash / 192 KB SRAM" },
      { label: "Giao tiếp", value: "Ethernet, USB OTG, CAN, SPI, I2C, USART" },
    ],
  },
  STM32F103C8T6: {
    package: "LQFP-48 (7x7 mm)",
    voltageRange: "2.0V – 3.6V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 3 (168 hrs)",
    pinCount: "48",
    extraSpecs: [
      { label: "Lõi vi xử lý", value: "ARM Cortex-M3 (72 MHz)" },
      { label: "Bộ nhớ Flash / SRAM", value: "64 KB Flash / 20 KB SRAM" },
      { label: "ADC", value: "2x 12-bit, 10 channels" },
    ],
  },
  STM32H743VIT6: {
    package: "LQFP-100 (14x14 mm)",
    voltageRange: "1.62V – 3.6V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 3 (168 hrs)",
    pinCount: "100",
    extraSpecs: [
      { label: "Lõi vi xử lý", value: "ARM Cortex-M7 (480 MHz)" },
      { label: "Bộ nhớ Flash / RAM", value: "2 MB Flash / 1 MB RAM" },
      { label: "DMA & Ngoại vi", value: "16-bit ADC, FD-CAN, Ethernet, TFT-LCD" },
    ],
  },
  "ESP32-WROOM-32E-N4": {
    package: "SMD Module (18x25.5x3.1 mm)",
    voltageRange: "3.0V – 3.6V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 3 (168 hrs)",
    pinCount: "38",
    extraSpecs: [
      { label: "Chuẩn không dây", value: "Wi-Fi 802.11 b/g/n + BLE 4.2" },
      { label: "Bộ nhớ Flash", value: "4 MB Quad SPI Flash" },
      { label: "Ăng-ten", value: "PCB On-board Antenna" },
    ],
  },
  "ATMEGA328P-AU": {
    package: "TQFP-32 (7x7 mm)",
    voltageRange: "1.8V – 5.5V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 3 (168 hrs)",
    pinCount: "32",
    extraSpecs: [
      { label: "Kiến trúc", value: "8-bit AVR (20 MHz)" },
      { label: "Bộ nhớ", value: "32 KB Flash / 2 KB SRAM / 1 KB EEPROM" },
    ],
  },
  "LM2596S-5.0/NOPB": {
    package: "TO-263-5 (DDPAK)",
    voltageRange: "4.5V – 40V (Input) / 5.0V (Out)",
    operatingTemp: "-40°C đến +125°C",
    mountingType: "SMD / SMT",
    msl: "Level 3 (168 hrs)",
    pinCount: "5",
    extraSpecs: [
      { label: "Dòng ra tối đa", value: "3.0 A" },
      { label: "Tần số chuyển mạch", value: "150 kHz" },
    ],
  },
  TPS54331DR: {
    package: "SOIC-8 (3.9x4.9 mm)",
    voltageRange: "3.5V – 28V (Input)",
    operatingTemp: "-40°C đến +150°C (Tj)",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "8",
    extraSpecs: [
      { label: "Dòng ra tối đa", value: "3.0 A" },
      { label: "Tần số chuyển mạch", value: "570 kHz" },
    ],
  },
  TPS63020DSJR: {
    package: "VSON-14 (4x3 mm)",
    voltageRange: "1.8V – 5.5V (Input)",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 2 (1 Year)",
    pinCount: "14",
    extraSpecs: [
      { label: "Kiến trúc", value: "Single-Inductor Buck-Boost" },
      { label: "Hiệu suất tối đa", value: "96%" },
    ],
  },
  "AMS1117-3.3": {
    package: "SOT-223-4",
    voltageRange: "4.5V – 15V (Input) / 3.3V (Out)",
    operatingTemp: "-40°C đến +125°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "4",
    extraSpecs: [
      { label: "Dòng ra tối đa", value: "1.0 A" },
      { label: "Điện áp rơi (Dropout)", value: "1.1 V (Typ)" },
    ],
  },
  GRM188R71C104KA01D: {
    package: "0603 (1608 Metric)",
    voltageRange: "16V DC Rated",
    operatingTemp: "-55°C đến +125°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "2",
    extraSpecs: [
      { label: "Điện dung & Sai số", value: "0.1 µF (100 nF) ±10%" },
      { label: "Chất điện môi", value: "X7R" },
    ],
  },
  GRM21BR61A106KE19L: {
    package: "0805 (2012 Metric)",
    voltageRange: "10V DC Rated",
    operatingTemp: "-55°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "2",
    extraSpecs: [
      { label: "Điện dung & Sai số", value: "10 µF ±10%" },
      { label: "Chất điện môi", value: "X5R" },
    ],
  },
  GCM188R71H103KA37D: {
    package: "0603 (1608 Metric)",
    voltageRange: "50V DC Rated",
    operatingTemp: "-55°C đến +125°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "2",
    extraSpecs: [
      { label: "Điện dung & Chuẩn", value: "10 nF ±10% (AEC-Q200)" },
      { label: "Chất điện môi", value: "X7R" },
    ],
  },
  "RC0603FR-0710KL": {
    package: "0603 (1608 Metric)",
    voltageRange: "75V Max Working",
    operatingTemp: "-55°C đến +155°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "2",
    extraSpecs: [
      { label: "Giá trị & Sai số", value: "10 kΩ ±1%" },
      { label: "Công suất định mức", value: "0.1 W (1/10W)" },
    ],
  },
  CRCW0805100RFKEA: {
    package: "0805 (2012 Metric)",
    voltageRange: "150V Max Working",
    operatingTemp: "-55°C đến +155°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "2",
    extraSpecs: [
      { label: "Giá trị & Sai số", value: "100 Ω ±1% (AEC-Q200)" },
      { label: "Công suất định mức", value: "0.125 W (1/8W)" },
    ],
  },
  MAX232IDR: {
    package: "SOIC-16",
    voltageRange: "4.5V – 5.5V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "16",
    extraSpecs: [
      { label: "Chuẩn giao tiếp", value: "Dual RS-232 (120 kbps)" },
      { label: "Tụ ngoài yêu cầu", value: "4x 1.0 µF" },
    ],
  },
  SN65HVD230DR: {
    package: "SOIC-8",
    voltageRange: "3.0V – 3.6V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "8",
    extraSpecs: [
      { label: "Chuẩn giao tiếp", value: "CAN Bus Transceiver (1 Mbps)" },
      { label: "Bảo vệ ESD", value: "±16 kV HBM" },
    ],
  },
  "FT232RL-REEL": {
    package: "SSOP-28",
    voltageRange: "3.3V – 5.25V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 3 (168 hrs)",
    pinCount: "28",
    extraSpecs: [
      { label: "Giao thức", value: "USB 2.0 Full Speed to UART" },
      { label: "Tốc độ Baud", value: "300 bps – 3 Mbps" },
    ],
  },
  LM358DR: {
    package: "SOIC-8",
    voltageRange: "3.0V – 32V (Single) / ±1.5V – ±16V",
    operatingTemp: "0°C đến +70°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "8",
    extraSpecs: [
      { label: "Số kênh", value: "2 (Dual Op-Amp)" },
      { label: "Băng thông (GBW)", value: "700 kHz" },
    ],
  },
  "DS1307Z+": {
    package: "SOIC-8 (150 mil)",
    voltageRange: "4.5V – 5.5V",
    operatingTemp: "0°C đến +70°C",
    mountingType: "SMD / SMT",
    msl: "Level 1 (Unlimited)",
    pinCount: "8",
    extraSpecs: [
      { label: "Giao tiếp", value: "I2C (100 kHz)" },
      { label: "PIN dự phòng (VBAT)", value: "2.0V – 3.5V" },
    ],
  },
  MC68HC908QY4CP: {
    package: "PDIP-16 (Through-Hole)",
    voltageRange: "2.7V – 5.5V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "Through-Hole (THT)",
    msl: "N/A (Through-Hole)",
    pinCount: "16",
    extraSpecs: [
      { label: "Kiến trúc", value: "8-bit HC08 (8 MHz)" },
      { label: "Bộ nhớ", value: "4 KB Flash / 128 B RAM" },
    ],
  },
};

function computeRiskBreakdown(part: ElectronicPart): RiskBreakdown {
  const lifecycleRisk =
    part.LifecycleStatus === "Obsolete"
      ? 10
      : part.LifecycleStatus === "EOL"
      ? 9
      : part.LifecycleStatus === "NRND"
      ? 7
      : Math.max(1, Math.min(4, part.RiskScore));

  const supplyChainRisk =
    part.StockCount === 0
      ? 10
      : part.LeadTimeWeeks >= 24
      ? 8
      : part.LeadTimeWeeks >= 16
      ? 5
      : Math.max(1, part.RiskScore);

  const complianceRisk = part.RoHS === "No" ? 9 : 1;

  return {
    lifecycleRisk,
    supplyChainRisk,
    complianceRisk,
  };
}

function buildCrossRefComparison(
  basePart: ElectronicPart,
  baseSpecs: ParametricSpecs,
  xref: CrossReference
): CrossRefComparison {
  if (xref.matchType === "Pin-to-Pin") {
    const notesLower = (xref.notes ?? "").toLowerCase();
    const hasTempNote = notesLower.includes("temperature");
    return {
      equivalencePercent: hasTempNote ? 95 : 100,
      package: baseSpecs.package,
      voltageRange: baseSpecs.voltageRange,
      operatingTemp: hasTempNote
        ? "-40°C đến +85°C (Mở rộng)"
        : baseSpecs.operatingTemp,
      diffLabel: hasTempNote
        ? "Pin-to-Pin, khác dải nhiệt độ"
        : "Tương đương 100% (Drop-in)",
      isExactDropIn: !hasTempNote,
    };
  }

  if (xref.matchType === "Form-Fit-Function") {
    const isAutoDiff = (xref.notes ?? "").toLowerCase().includes("aec-q200");
    return {
      equivalencePercent: isAutoDiff ? 90 : 95,
      package: baseSpecs.package,
      voltageRange: baseSpecs.voltageRange,
      operatingTemp: baseSpecs.operatingTemp,
      diffLabel: isAutoDiff
        ? "Khác chuẩn chất lượng (Non-AEC-Q200)"
        : "Tương thích kích thước & chân (Form-Fit-Function)",
      isExactDropIn: !isAutoDiff,
    };
  }

  // Functional Equivalent
  const tempUpgrade = (xref.notes ?? "").toLowerCase().includes("accuracy");
  return {
    equivalencePercent: 75,
    package: "Cần kiểm tra lại footprint",
    voltageRange: baseSpecs.voltageRange,
    operatingTemp: tempUpgrade
      ? "-40°C đến +85°C (Khác dải nhiệt)"
      : baseSpecs.operatingTemp,
    diffLabel: "Tương đương chức năng – cần chỉnh sửa PCB/Firmware",
    isExactDropIn: false,
  };
}

export function getPartExtendedData(part: ElectronicPart): PartExtendedData {
  const parametricSpecs: ParametricSpecs = {
    package: "Standard SMD",
    voltageRange: "3.3V – 5.0V",
    operatingTemp: "-40°C đến +85°C",
    mountingType: "SMD / SMT",
    msl: "Level 1",
    pinCount: "N/A",
    extraSpecs: [],
    ...SPECIFIC_SPECS[part.MPN],
  };

  const crossRefComparisons: Record<string, CrossRefComparison> = {};
  for (const xref of part.CrossReferences) {
    crossRefComparisons[xref.mpn] = buildCrossRefComparison(
      part,
      parametricSpecs,
      xref
    );
  }

  return {
    riskBreakdown: computeRiskBreakdown(part),
    parametricSpecs,
    crossRefComparisons,
  };
}
