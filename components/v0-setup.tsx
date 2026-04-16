"use client";

import { SetupToolbar } from "@joycostudio/v0-setup";

export const V0Setup = () => {
  return (
    <SetupToolbar
      title="V0 Newsletter Setup"
      description="Setup your V0 Newsletter"
      envCheckAction={() => Promise.resolve({ success: true })}
    />
  );
};

export default V0Setup;
