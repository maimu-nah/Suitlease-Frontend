import { useEffect, useState } from "react";
import { api as axios } from "../../api";
import { toast } from "react-hot-toast";
import { Agreement } from "../../types";

interface DecisionParams{
  id:string;
  accepted:boolean;
}

const AgreementRequests = () => {
  const [requests, setRequests] = useState<Agreement[]>([]);

  useEffect(() => {
    // Fetch all pending agreements
    axios.get("/api/agreements/pending")
      .then(res => {
        setRequests(res.data || []);
      })
      .catch(() => {
        toast.error("Failed to fetch agreement requests");
      });
  }, []);

  const handleDecision = async ({ id, accepted }: DecisionParams) => {

    try {
      const { data } = await axios.patch(`/agreements/respond/${id}`, {
        accepted,
      });

      if (data.success) {
        toast.success(`Request ${accepted ? "accepted" : "rejected"} successfully`);
        setRequests(prev => prev.filter(req => req._id !== id));
      } else {
        toast.error(data.message || "Something went wrong");
      }
    } catch {
      toast.error("Failed to process the request");
    }
  };



  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Agreement Requests</h2>

      {requests.length === 0 ? (
        <p>No pending requests.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="table w-full">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Floor</th>
                <th>Block</th>
                <th>Room</th>
                <th>Rent</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map(req => (
                <tr key={req._id}>
                  <td>{req.name}</td>
                  <td>{req.email}</td>
                  <td>{req.floor ?? req.floorNo}</td>
                  <td>{req.block ?? req.blockName}</td>
                  <td>{req.apartmentNo}</td>
                  <td>{req.rent}</td>
                  <td>{new Date(parseInt(req._id!.substring(0, 8), 16) * 1000).toLocaleDateString()}</td>
                  <td className="flex gap-2">


                    <button
                      onClick={() =>
                        handleDecision({ id: req._id!, accepted: true })
                      }
                      className="btn btn-sm btn-success"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() =>
                        handleDecision({ id: req._id!, accepted: false })
                      }
                      className="btn btn-sm btn-error"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AgreementRequests;

