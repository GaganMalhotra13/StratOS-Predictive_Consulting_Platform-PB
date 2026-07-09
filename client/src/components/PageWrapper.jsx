import React from "react";
import { motion } from "framer-motion";

const PageWrapper = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
    animate={{ opacity: 1, y: 0,  filter: "blur(0px)" }}
    exit={{    opacity: 0, y: -8, filter: "blur(4px)" }}
    transition={{
      duration: 0.35,
      ease:     [0.25, 0.46, 0.45, 0.94],
    }}
    style={{ height: "100%" }}
  >
    {children}
  </motion.div>
);

export default PageWrapper;