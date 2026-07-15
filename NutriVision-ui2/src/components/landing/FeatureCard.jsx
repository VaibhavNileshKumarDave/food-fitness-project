import { motion } from "framer-motion";

const FeatureCard = ({ icon: Icon, title, description, index = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.5, delay: index * 0.1, ease: "easeOut" }}
      whileHover={{ y: -8, transition: { duration: 0.25 } }}
      className="group rounded-[32px] bg-white/80 backdrop-blur-sm border border-white/50 p-8 shadow-lg transition-all duration-300 hover:shadow-2xl"
    >
      <motion.div
        className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-olive-leaf/10 to-copperwood/10 shadow-sm"
        whileHover={{ rotate: 10, scale: 1.1 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        <Icon size={30} className="text-olive-leaf" />
      </motion.div>

      <h4 className="group-hover:text-olive-leaf transition-colors duration-300">
        {title}
      </h4>

      <p className="mt-4 text-gray-600 leading-relaxed">
        {description}
      </p>
    </motion.div>
  );
};

export default FeatureCard;
