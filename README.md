# tui-pkpdsim
[![release](https://img.shields.io/github/v/release/matthiaskoenig/tui-pkpdsim?color=2f6fd0)](https://github.com/matthiaskoenig/tui-pkpdsim/releases)
[![ci](https://github.com/matthiaskoenig/tui-pkpdsim/actions/workflows/ci.yml/badge.svg)](https://github.com/matthiaskoenig/tui-pkpdsim/actions/workflows/ci.yml)
[![documentation](https://github.com/matthiaskoenig/tui-pkpdsim/actions/workflows/docs.yml/badge.svg)](https://github.com/matthiaskoenig/tui-pkpdsim/actions/workflows/docs.yml)
[![Documentation](https://img.shields.io/badge/docs-tui--pkpdsim-3f51b5.svg)](https://matthiaskoenig.github.io/tui-pkpdsim)
[![TUIO](https://img.shields.io/badge/TUIO-1.1%20%7C%202.0-00897b.svg)](https://tuio.org/)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/license/MIT)

## Overview

Four tables you can touch, built on the PBPK/PD models of [pkpdsim](https://github.com/matthiaskoenig/pkpdsim). Put a physical object on a multitouch table, turn it, and the model answers: the blood pressure changes, the liver grows back, the drug moves through the body. The input is [TUIO](https://tuio.org/), the protocol of tangible surfaces. A mouse works too, so everything runs on a laptop as well.

![The body, with the four tables around it](docs/images/body.png)

The tables are the circulation, liver surgery, a drug through the body, and a liver on a perfusion machine. Each speaks English, German and Spanish, at three levels, and reads itself aloud.

**Documentation: [matthiaskoenig.github.io/tui-pkpdsim](https://matthiaskoenig.github.io/tui-pkpdsim)** - what the tables are, how to run one at a booth or on a laptop, and how the repository is put together.

## How to cite

If you use `tui-pkpdsim` please cite the archived software on [Zenodo](https://zenodo.org/) and the repository itself:

> König, M. (2026). *tui-pkpdsim: tangible table applications of the PBPK/PD models of pkpdsim* [Computer software]. https://github.com/matthiaskoenig/tui-pkpdsim

```bibtex
@software{konig_tui_pkpdsim,
  author    = {König, Matthias},
  title     = {tui-pkpdsim: tangible table applications of the PBPK/PD models of pkpdsim},
  year      = {2026},
  publisher = {GitHub},
  url       = {https://github.com/matthiaskoenig/tui-pkpdsim},
}
```

## License

* Source code: [MIT](https://opensource.org/license/MIT)
* Documentation: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
* Models: the license of the model repository they come from
* The anatomy is adapted from the [EMBL-EBI Expression Atlas anatomograms](https://github.com/ebi-gene-expression-group/anatomogram) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.

## Funding

Matthias König is supported by the German Research Foundation (DFG) within the Research Unit Programme FOR 5151 "QuaLiPerF (Quantifying Liver Perfusion-Function Relationship in Complex Resection - A Systems Medicine Approach)" by grant number 436883643 and by grant number 465194077 (Priority Programme SPP 2311, Subproject SimLivA).

Matthias König was supported by the Federal Ministry of Education and Research (BMBF, Germany) within the research network Systems Medicine of the Liver (**LiSyM**, grant number 031L0054).

© 2026 [Matthias König](https://livermetabolism.com)
