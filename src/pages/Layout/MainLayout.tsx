import Banner from '../Home/Banner';
import ApartmentSection from '../Home/ApartmentSection';
import HowItWorks from '../Home/HowItWorks';
import BuiltForBothSides from '../Home/BuiltForBothSides';
import AgreementTrustStrip from '../Home/AgreementTrustStrip';

const MainLayout = () => {
    return (
        <div>
            <Banner />
            <ApartmentSection />
            <HowItWorks />
            <BuiltForBothSides />
            <AgreementTrustStrip />
        </div>
    );
};

export default MainLayout;
