import HomePage2 from "./HomePage2";
import HomePage3 from "./HomePage3";
import HomePage4 from "./HomePage4";
import DashboardLayout from "../../../layouts/Dashboard";
import HomePage1 from "./HomePage1";
import LearningModesHomeSection from "../components/LearningModesHomeSection";
import StudyPetCard from "../../pet/StudyPetCard";

export default function HomePage() {
  return (
    <>
      <DashboardLayout>
        <HomePage1 />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><StudyPetCard /></div>
        <LearningModesHomeSection />
        <HomePage2 />
        <HomePage3 />
        <HomePage4 />
      </DashboardLayout>
    </>
  );
}

