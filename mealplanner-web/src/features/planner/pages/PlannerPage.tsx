import { Navigate, Route, Routes } from "react-router-dom";
import Step1Account from "../step1/Step1Account";
import Step2Goal from "../step2/Step2Goal";
import Step3EatingStyle from "../step3/Step3EatingStyle";
import Step4Foods from "../step4/Step4Foods";
import Step5Budget from "../step5/Step5Budget";

// Onboarding steps, routed under /planner/*.
export default function PlannerPage() {
    return (
        <Routes>
            <Route index element={<Navigate to="account" replace />} />
            <Route path="account" element={<Step1Account />} />
            <Route path="goal" element={<Step2Goal />} />
            <Route path="eating-style" element={<Step3EatingStyle />} />
            <Route path="foods" element={<Step4Foods />} />
            <Route path="budget" element={<Step5Budget />} />
        </Routes>
    );
}
