export const APP_CONFIG = {
  name:        "StratOS",
  nameStyled:  { prefix: "STRAT", suffix: "OS" },
  tagline:     "Diagnostic Intelligence Platform",
  subtitle:    "APR Framework Engine",
  footer:      "Assess · Predict · Recommend",
  version:     "1.0.0",
  apiBase:     process.env.REACT_APP_BASE_URL,
};

export const NAV_ITEMS = [
  { text: "Command Center",    path: "dashboard",     icon: "DashboardOutlined" },
  { text: "Assessment Nodes",  path: "nodes",         icon: "AdminPanelSettingsOutlined" },
  { text: "Diagnostic Ledger", path: "ledger",        icon: "ReceiptLongOutlined" },
  { text: "Audit Pipeline",    path: "audits",        icon: "PublicOutlined" },
  { text: "Notifications",     path: "notifications", icon: "NotificationsOutlined" },
];