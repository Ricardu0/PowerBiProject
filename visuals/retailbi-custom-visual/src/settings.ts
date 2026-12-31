"use strict";

import powerbi from "powerbi-visuals-api";
import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;

export class VisualSettingsCard extends FormattingSettingsCard {
    title = new formattingSettings.TextInput({
        name: "title",
        displayName: "Title",
        placeholder: "RetailBI Analytics",
        value: "RetailBI Analytics"
    });

    subtitle = new formattingSettings.TextInput({
        name: "subtitle",
        displayName: "Subtitle",
        placeholder: "Online Retail II",
        value: "Online Retail II"
    });

    currencySymbol = new formattingSettings.TextInput({
        name: "currencySymbol",
        displayName: "Currency symbol",
        placeholder: "£",
        value: "£"
    });

    accentColor = new formattingSettings.ColorPicker({
        name: "accentColor",
        displayName: "Accent color",
        value: { value: "#1d4ed8" }
    });

    backgroundColor = new formattingSettings.ColorPicker({
        name: "backgroundColor",
        displayName: "Background color",
        value: { value: "#ffffff" }
    });

    topRows = new formattingSettings.NumUpDown({
        name: "topRows",
        displayName: "Top rows on Overview",
        value: 8,
        options: {
            minValue: {
                value: 3,
                type: powerbi.visuals.ValidatorType.Min
            },
            maxValue: {
                value: 25,
                type: powerbi.visuals.ValidatorType.Max
            }
        }
    });

    defaultPage = new formattingSettings.ItemDropdown({
        name: "defaultPage",
        displayName: "Default tab",
        items: [
            { value: "overview", displayName: "Overview" },
            { value: "breakdown", displayName: "Breakdown" },
            { value: "pareto", displayName: "Pareto" },
            { value: "insights", displayName: "Insights" }
        ],
        value: { value: "overview", displayName: "Overview" }
    });

    name: string = "visualSettings";
    displayName: string = "RetailBI Settings";
    slices: Array<FormattingSettingsSlice> = [
        this.title,
        this.subtitle,
        this.currencySymbol,
        this.accentColor,
        this.backgroundColor,
        this.topRows,
        this.defaultPage
    ];
}

export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    visualSettingsCard = new VisualSettingsCard();
    cards = [this.visualSettingsCard];
}
