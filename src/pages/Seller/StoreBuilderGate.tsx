import React from "react";
import { StoreBuilderActive } from "./StoreBuilder/StoreBuilderActive";

export const StoreBuilderGate: React.FC = () => {
  return (
    <div className="h-full">
      <StoreBuilderActive />
    </div>
  );
};

