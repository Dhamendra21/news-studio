import { asyncHandler } from "../../utils/async-handler.js";
import { exportContentPackage } from "./content-export.service.js";

export const exportPackageController = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { format = "json" } = req.query;

  const exported = await exportContentPackage(id, format);

  res.setHeader("Content-Disposition", `attachment; filename="${exported.filename}"`);
  res.setHeader("Content-Type", exported.contentType);

  if (exported.contentType === "application/json") {
    return res.status(200).send(JSON.stringify(exported.data, null, 2));
  }

  return res.status(200).send(exported.data);
});

