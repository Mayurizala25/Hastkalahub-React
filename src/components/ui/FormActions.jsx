import React from "react";

function FormActions({ children, align = "start" }) {
  return (
    <div className={`ui-actions ui-actions--${align}`.trim()}>
      {children}
    </div>
  );
}

export default FormActions;
