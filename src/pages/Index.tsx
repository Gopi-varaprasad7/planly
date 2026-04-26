// Repurpose Index as the Dashboard route content holder is no longer needed —
// Routing now uses AppLayout + Dashboard directly. This file is kept only as a
// safety fallback in case anything imports it.

import Dashboard from "./Dashboard";

const Index = () => <Dashboard />;

export default Index;
