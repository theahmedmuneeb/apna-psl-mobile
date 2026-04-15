import React from "react";
import { SvgXml, type SvgProps } from "react-native-svg";

const PhTicketIcon = (props: Omit<SvgProps, "xml">) => {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path fill="currentColor" d="M232 104a8 8 0 0 0 8-8V64a16 16 0 0 0-16-16H32A16 16 0 0 0 16 64V96a8 8 0 0 0 8 8a24 24 0 0 1 0 48a8 8 0 0 0-8 8v32a16 16 0 0 0 16 16H224a16 16 0 0 0 16-16V160a8 8 0 0 0-8-8a24 24 0 0 1 0-48M32 167.2a40 40 0 0 0 0-78.4V64H88V192H32Zm192 0V192H104V64H224V88.8a40 40 0 0 0 0 78.4Z"/></svg>`;

  return <SvgXml xml={xml} {...props} />;
};

export default PhTicketIcon;
