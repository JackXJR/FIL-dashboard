import { HashRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Overview from "@/pages/Overview";
import ActiveMiners from "@/pages/ActiveMiners";
import NetworkPower from "@/pages/NetworkPower";
import MiningYield from "@/pages/MiningYield";
import BaseData from "@/pages/BaseData";
import ContractBalance from "@/pages/ContractBalance";
import ContractCount from "@/pages/ContractCount";
import EvmTxs from "@/pages/EvmTxs";
import EvmGas from "@/pages/EvmGas";
import InvestmentVerdict from "@/pages/InvestmentVerdict";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Overview />} />
          <Route path="/active-miners" element={<ActiveMiners />} />
          <Route path="/network-power" element={<NetworkPower />} />
          <Route path="/mining-yield" element={<MiningYield />} />
          <Route path="/base-data" element={<BaseData />} />
          <Route path="/contract-balance" element={<ContractBalance />} />
          <Route path="/contract-count" element={<ContractCount />} />
          <Route path="/evm-txs" element={<EvmTxs />} />
          <Route path="/evm-gas" element={<EvmGas />} />
          <Route path="/investment-verdict" element={<InvestmentVerdict />} />
          <Route
            path="*"
            element={
              <div className="mx-auto max-w-6xl py-24 text-center">
                <div className="eyebrow">404</div>
                <h1 className="mt-4 font-display text-3xl text-mist-50">页面未找到</h1>
                <p className="mt-3 text-mist-400">该指标尚未上线，敬请期待。</p>
              </div>
            }
          />
        </Route>
      </Routes>
    </Router>
  );
}
